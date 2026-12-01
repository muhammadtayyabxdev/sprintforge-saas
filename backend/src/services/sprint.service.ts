import mongoose from "mongoose";
import SprintModel, {
  SprintStatusEnum,
  SprintStatusEnumType,
} from "../models/sprint.model";
import TaskModel from "../models/task.model";
import MemberModel from "../models/member.model";
import ProjectModel from "../models/project.model";
import { TaskStatusEnum } from "../enums/task.enum";
import { BadRequestException, NotFoundException } from "../utils/appError";

const buildSprintBurndown = (
  sprint: { startDate: Date; endDate: Date },
  tasks: Array<{ status: string; updatedAt: Date }>
) => {
  const start = new Date(sprint.startDate);
  start.setUTCHours(0, 0, 0, 0);
  const end = new Date(sprint.endDate);
  end.setUTCHours(0, 0, 0, 0);

  const dayMs = 24 * 60 * 60 * 1000;
  const rawDays = Math.max(Math.round((end.getTime() - start.getTime()) / dayMs), 1);
  const totalDays = Math.min(rawDays, 30);
  const totalTasks = tasks.length;
  const now = new Date();

  const points: Array<{
    day: string;
    idealRemaining: number;
    actualRemaining: number | null;
  }> = [];

  for (let i = 0; i <= totalDays; i += 1) {
    const dayDate = new Date(start.getTime() + i * dayMs);
    const dayEnd = new Date(dayDate.getTime() + dayMs - 1);
    const label = dayDate.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });

    const idealRemaining = Number(
      (totalTasks - (totalTasks * i) / Math.max(totalDays, 1)).toFixed(1)
    );

    let actualRemaining: number | null = null;
    if (dayDate <= now) {
      const doneByDay = tasks.filter(
        (t) =>
          t.status === TaskStatusEnum.DONE && new Date(t.updatedAt) <= dayEnd
      ).length;
      actualRemaining = Math.max(totalTasks - doneByDay, 0);
    }

    points.push({
      day: label,
      idealRemaining,
      actualRemaining,
    });
  }

  return points;
};

export const createSprintService = async (
  workspaceId: string,
  userId: string,
  body: {
    name: string;
    goal?: string;
    projectId?: string | null;
    startDate: string;
    endDate: string;
  }
) => {
  if (body.projectId) {
    const project = await ProjectModel.findOne({
      _id: body.projectId,
      workspace: workspaceId,
    });
    if (!project) {
      throw new NotFoundException(
        "Project not found or does not belong to this workspace"
      );
    }
  }

  const sprint = await SprintModel.create({
    name: body.name,
    goal: body.goal || "",
    workspace: workspaceId,
    project: body.projectId || null,
    status: SprintStatusEnum.PLANNING,
    startDate: new Date(body.startDate),
    endDate: new Date(body.endDate),
    createdBy: userId,
  });

  return { sprint };
};

export const getWorkspaceSprintsService = async (workspaceId: string) => {
  const workspaceObjId = new mongoose.Types.ObjectId(workspaceId);

  const [sprints, tasks] = await Promise.all([
    SprintModel.find({ workspace: workspaceObjId })
      .populate("project", "_id name emoji")
      .populate("createdBy", "_id name profilePicture")
      .sort({ status: 1, startDate: -1 })
      .lean(),
    TaskModel.find({ workspace: workspaceObjId, sprint: { $ne: null } })
      .select("_id sprint status updatedAt")
      .lean(),
  ]);

  const tasksBySprint = new Map<string, Array<{ status: string; updatedAt: Date }>>();
  for (const task of tasks) {
    const sId = task.sprint?.toString();
    if (!sId) continue;
    const list = tasksBySprint.get(sId) || [];
    list.push({ status: task.status, updatedAt: task.updatedAt });
    tasksBySprint.set(sId, list);
  }

  const enrichedSprints = sprints.map((sp) => {
    const sprintTasks = tasksBySprint.get(sp._id.toString()) || [];
    const total = sprintTasks.length;
    const done = sprintTasks.filter(
      (t) => t.status === TaskStatusEnum.DONE
    ).length;
    const inProgress = sprintTasks.filter(
      (t) => t.status === TaskStatusEnum.IN_PROGRESS
    ).length;

    return {
      ...sp,
      taskStats: {
        total,
        done,
        inProgress,
        remaining: Math.max(total - done, 0),
      },
      burndown: buildSprintBurndown(sp, sprintTasks),
    };
  });

  return { sprints: enrichedSprints };
};

export const updateSprintService = async (
  workspaceId: string,
  sprintId: string,
  body: {
    name: string;
    goal?: string;
    startDate: string;
    endDate: string;
  }
) => {
  const sprint = await SprintModel.findOneAndUpdate(
    { _id: sprintId, workspace: workspaceId },
    {
      name: body.name,
      goal: body.goal ?? "",
      startDate: new Date(body.startDate),
      endDate: new Date(body.endDate),
    },
    { new: true }
  );

  if (!sprint) {
    throw new NotFoundException("Sprint not found in this workspace");
  }

  return { sprint };
};

export const updateSprintStatusService = async (
  workspaceId: string,
  sprintId: string,
  status: SprintStatusEnumType
) => {
  const sprint = await SprintModel.findOne({
    _id: sprintId,
    workspace: workspaceId,
  });

  if (!sprint) {
    throw new NotFoundException("Sprint not found in this workspace");
  }

  if (status === SprintStatusEnum.ACTIVE) {
    const existingActive = await SprintModel.findOne({
      workspace: workspaceId,
      status: SprintStatusEnum.ACTIVE,
      _id: { $ne: sprintId },
    });

    if (existingActive) {
      throw new BadRequestException(
        `Sprint "${existingActive.name}" is already active. Complete it before starting a new sprint.`
      );
    }
  }

  let movedToBacklogCount = 0;

  if (status === SprintStatusEnum.COMPLETED) {
    sprint.completedAt = new Date();
    const moveRes = await TaskModel.updateMany(
      {
        workspace: workspaceId,
        sprint: sprintId,
        status: { $ne: TaskStatusEnum.DONE },
      },
      { $set: { sprint: null } }
    );
    movedToBacklogCount = moveRes.modifiedCount || 0;
  } else {
    sprint.completedAt = null;
  }

  sprint.status = status;
  await sprint.save();

  const members = await MemberModel.find({ workspaceId })
    .select("userId")
    .lean();

  return {
    sprint,
    movedToBacklogCount,
    memberUserIds: members.map((m) => m.userId.toString()),
  };
};

export const assignTaskToSprintService = async (
  workspaceId: string,
  sprintId: string,
  taskId: string,
  assign: boolean
) => {
  const sprint = await SprintModel.findOne({
    _id: sprintId,
    workspace: workspaceId,
  });
  if (!sprint) {
    throw new NotFoundException("Sprint not found in this workspace");
  }

  const task = await TaskModel.findOneAndUpdate(
    { _id: taskId, workspace: workspaceId },
    { sprint: assign ? sprintId : null },
    { new: true }
  );

  if (!task) {
    throw new NotFoundException("Task not found in this workspace");
  }

  return { task, sprint };
};

export const deleteSprintService = async (
  workspaceId: string,
  sprintId: string
) => {
  const sprint = await SprintModel.findOneAndDelete({
    _id: sprintId,
    workspace: workspaceId,
  });

  if (!sprint) {
    throw new NotFoundException("Sprint not found in this workspace");
  }

  await TaskModel.updateMany(
    { workspace: workspaceId, sprint: sprintId },
    { $set: { sprint: null } }
  );

  return { sprint };
};
