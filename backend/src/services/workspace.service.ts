import mongoose from "mongoose";
import { Roles } from "../enums/role.enum";
import MemberModel from "../models/member.model";
import RoleModel from "../models/roles-permission.model";
import UserModel from "../models/user.model";
import WorkspaceModel from "../models/workspace.model";
import ActivityLogModel from "../models/activity-log.model";
import NotificationModel from "../models/notification.model";
import TaskCommentModel from "../models/task-comment.model";
import { BadRequestException, NotFoundException } from "../utils/appError";
import TaskModel from "../models/task.model";
import { TaskPriorityEnum, TaskStatusEnum } from "../enums/task.enum";
import ProjectModel from "../models/project.model";
import SprintModel from "../models/sprint.model";

export const createWorkspaceService = async (
  userId: string,
  body: {
    name: string;
    description?: string | undefined;
  }
) => {
  const { name, description } = body;
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const user = await UserModel.findById(userId).session(session);
    if (!user) {
      throw new NotFoundException("User not found");
    }

    const ownerRole = await RoleModel.findOne({ name: Roles.OWNER }).session(
      session
    );
    if (!ownerRole) {
      throw new NotFoundException("Owner role not found");
    }

    const workspace = new WorkspaceModel({
      name,
      description,
      owner: user._id,
    });
    await workspace.save({ session });

    const member = new MemberModel({
      userId: user._id,
      workspaceId: workspace._id,
      role: ownerRole._id,
      joinedAt: new Date(),
    });
    await member.save({ session });

    user.currentWorkspace = workspace._id as mongoose.Types.ObjectId;
    await user.save({ session });

    await session.commitTransaction();
    session.endSession();

    return { workspace };
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    throw error;
  }
};

export const getAllWorkspacesUserIsMemberService = async (userId: string) => {
  const memberships = await MemberModel.find({ userId })
    .populate("workspaceId")
    .select("-password")
    .exec();

  const workspaces = memberships
    .map((membership) => membership.workspaceId)
    .filter(Boolean);

  return { workspaces };
};

export const getWorkspaceByIdService = async (workspaceId: string) => {
  const workspace = await WorkspaceModel.findById(workspaceId);

  if (!workspace) {
    throw new NotFoundException("Workspace not found");
  }

  const members = await MemberModel.find({
    workspaceId,
  }).populate("role");

  const workspaceWithMembers = {
    ...workspace.toObject(),
    members,
  };

  return {
    workspace: workspaceWithMembers,
  };
};

export const getWorkspaceMembersService = async (workspaceId: string) => {
  const members = await MemberModel.find({
    workspaceId,
  })
    .populate("userId", "name email profilePicture -password")
    .populate("role", "name");

  const roles = await RoleModel.find({}, { name: 1, _id: 1 })
    .select("-permission")
    .lean();

  return { members, roles };
};

export const getWorkspaceAnalyticsService = async (workspaceId: string) => {
  const startOfToday = new Date();
  startOfToday.setUTCHours(0, 0, 0, 0);
  const workspaceObjectId = new mongoose.Types.ObjectId(workspaceId);

  const [result] = await TaskModel.aggregate([
    {
      $match: {
        workspace: workspaceObjectId,
      },
    },
    {
      $facet: {
        totalTasks: [{ $count: "count" }],
        overdueTasks: [
          {
            $match: {
              dueDate: { $lt: startOfToday },
              status: { $ne: TaskStatusEnum.DONE },
            },
          },
          { $count: "count" },
        ],
        completedTasks: [
          {
            $match: {
              status: TaskStatusEnum.DONE,
            },
          },
          { $count: "count" },
        ],
        inProgressTasks: [
          {
            $match: {
              status: TaskStatusEnum.IN_PROGRESS,
            },
          },
          { $count: "count" },
        ],
        byStatus: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
        byPriority: [{ $group: { _id: "$priority", count: { $sum: 1 } } }],
      },
    },
  ]);

  const statusBreakdown: Record<string, number> = {
    [TaskStatusEnum.BACKLOG]: 0,
    [TaskStatusEnum.TODO]: 0,
    [TaskStatusEnum.IN_PROGRESS]: 0,
    [TaskStatusEnum.IN_REVIEW]: 0,
    [TaskStatusEnum.DONE]: 0,
  };
  for (const item of result?.byStatus || []) {
    if (item?._id) statusBreakdown[item._id] = item.count;
  }

  const priorityBreakdown: Record<string, number> = {
    [TaskPriorityEnum.LOW]: 0,
    [TaskPriorityEnum.MEDIUM]: 0,
    [TaskPriorityEnum.HIGH]: 0,
    [TaskPriorityEnum.URGENT]: 0,
  };
  for (const item of result?.byPriority || []) {
    if (item?._id) priorityBreakdown[item._id] = item.count;
  }

  const analytics = {
    totalTasks: result?.totalTasks?.[0]?.count || 0,
    overdueTasks: result?.overdueTasks?.[0]?.count || 0,
    completedTasks: result?.completedTasks?.[0]?.count || 0,
    inProgressTasks: result?.inProgressTasks?.[0]?.count || 0,
    statusBreakdown,
    priorityBreakdown,
  };

  return { analytics };
};

export const changeMemberRoleService = async (
  workspaceId: string,
  memberId: string,
  roleId: string
) => {
  const workspace = await WorkspaceModel.findById(workspaceId);
  if (!workspace) {
    throw new NotFoundException("Workspace not found");
  }

  if (workspace.owner.toString() === memberId.toString()) {
    throw new BadRequestException("Cannot change the workspace owner's role");
  }

  const role = await RoleModel.findById(roleId);
  if (!role) {
    throw new NotFoundException("Role not found");
  }

  const member = await MemberModel.findOne({
    userId: memberId,
    workspaceId,
  });

  if (!member) {
    throw new NotFoundException("Member not found in the workspace");
  }

  member.role = role;
  await member.save();

  return {
    member,
    roleName: role.name,
  };
};

export const removeMemberFromWorkspaceService = async (
  workspaceId: string,
  memberId: string
) => {
  const workspace = await WorkspaceModel.findById(workspaceId);
  if (!workspace) {
    throw new NotFoundException("Workspace not found");
  }

  if (workspace.owner.toString() === memberId.toString()) {
    throw new BadRequestException("Cannot remove the workspace owner");
  }

  const deletedMember = await MemberModel.findOneAndDelete({
    userId: memberId,
    workspaceId,
  });

  if (!deletedMember) {
    throw new NotFoundException("Member not found in the workspace");
  }

  const removedUser = await UserModel.findById(memberId);
  if (removedUser?.currentWorkspace?.equals(workspaceId)) {
    const fallbackMembership = await MemberModel.findOne({ userId: memberId });
    removedUser.currentWorkspace = fallbackMembership
      ? fallbackMembership.workspaceId
      : null;
    await removedUser.save();
  }

  return { removedUserId: memberId };
};

export const resetWorkspaceInviteCodeService = async (workspaceId: string) => {
  const workspace = await WorkspaceModel.findById(workspaceId);
  if (!workspace) {
    throw new NotFoundException("Workspace not found");
  }

  workspace.resetInviteCode();
  await workspace.save();

  return { inviteCode: workspace.inviteCode };
};

export const updateWorkspaceByIdService = async (
  workspaceId: string,
  name: string,
  description?: string
) => {
  const workspace = await WorkspaceModel.findById(workspaceId);
  if (!workspace) {
    throw new NotFoundException("Workspace not found");
  }

  workspace.name = name || workspace.name;
  workspace.description = description ?? workspace.description;
  await workspace.save();

  return {
    workspace,
  };
};

export const deleteWorkspaceService = async (
  workspaceId: string,
  userId: string
) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const workspace = await WorkspaceModel.findById(workspaceId).session(
      session
    );
    if (!workspace) {
      throw new NotFoundException("Workspace not found");
    }

    if (!workspace.owner.equals(new mongoose.Types.ObjectId(userId))) {
      throw new BadRequestException(
        "You are not authorized to delete this workspace"
      );
    }

    const user = await UserModel.findById(userId).session(session);
    if (!user) {
      throw new NotFoundException("User not found");
    }

    await ProjectModel.deleteMany({ workspace: workspace._id }).session(
      session
    );
    await TaskModel.deleteMany({ workspace: workspace._id }).session(session);
    await TaskCommentModel.deleteMany({ workspace: workspace._id }).session(
      session
    );
    await NotificationModel.deleteMany({ workspace: workspace._id }).session(
      session
    );
    await ActivityLogModel.deleteMany({ workspace: workspace._id }).session(
      session
    );
    await SprintModel.deleteMany({ workspace: workspace._id }).session(session);
    await MemberModel.deleteMany({
      workspaceId: workspace._id,
    }).session(session);

    if (user?.currentWorkspace?.equals(workspaceId)) {
      const memberWorkspace = await MemberModel.findOne({ userId }).session(
        session
      );
      user.currentWorkspace = memberWorkspace
        ? memberWorkspace.workspaceId
        : null;

      await user.save({ session });
    }

    await workspace.deleteOne({ session });

    await session.commitTransaction();
    session.endSession();

    return {
      currentWorkspace: user.currentWorkspace,
    };
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    throw error;
  }
};

export const getWorkspaceReportsService = async (workspaceId: string) => {
  const startOfToday = new Date();
  startOfToday.setUTCHours(0, 0, 0, 0);
  const workspaceObjectId = new mongoose.Types.ObjectId(workspaceId);

  const [analyticsRes, projects, members, sprints, projectStats, memberStats, sprintStats] =
    await Promise.all([
      getWorkspaceAnalyticsService(workspaceId),
      ProjectModel.find({ workspace: workspaceId })
        .select("_id name emoji")
        .lean(),
      MemberModel.find({ workspaceId })
        .populate("userId", "_id name email profilePicture")
        .populate("role", "name")
        .lean(),
      SprintModel.find({ workspace: workspaceId })
        .sort({ startDate: 1 })
        .lean(),
      TaskModel.aggregate([
        { $match: { workspace: workspaceObjectId } },
        {
          $group: {
            _id: "$project",
            total: { $sum: 1 },
            completed: {
              $sum: { $cond: [{ $eq: ["$status", TaskStatusEnum.DONE] }, 1, 0] },
            },
            inProgress: {
              $sum: {
                $cond: [{ $eq: ["$status", TaskStatusEnum.IN_PROGRESS] }, 1, 0],
              },
            },
            overdue: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $ne: ["$dueDate", null] },
                      { $lt: ["$dueDate", startOfToday] },
                      { $ne: ["$status", TaskStatusEnum.DONE] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]),
      TaskModel.aggregate([
        { $match: { workspace: workspaceObjectId, assignedTo: { $ne: null } } },
        {
          $group: {
            _id: "$assignedTo",
            assigned: { $sum: 1 },
            completed: {
              $sum: { $cond: [{ $eq: ["$status", TaskStatusEnum.DONE] }, 1, 0] },
            },
            inProgress: {
              $sum: {
                $cond: [{ $eq: ["$status", TaskStatusEnum.IN_PROGRESS] }, 1, 0],
              },
            },
          },
        },
      ]),
      TaskModel.aggregate([
        { $match: { workspace: workspaceObjectId, sprint: { $ne: null } } },
        {
          $group: {
            _id: "$sprint",
            planned: { $sum: 1 },
            completed: {
              $sum: { $cond: [{ $eq: ["$status", TaskStatusEnum.DONE] }, 1, 0] },
            },
          },
        },
      ]),
    ]);

  const projectStatMap = new Map(
    projectStats.map((item) => [item._id?.toString(), item])
  );
  const projectBreakdown = projects.map((proj) => {
    const stat = projectStatMap.get(proj._id.toString());
    const total = stat?.total || 0;
    const completed = stat?.completed || 0;
    return {
      projectId: proj._id.toString(),
      name: proj.name,
      emoji: proj.emoji,
      total,
      completed,
      inProgress: stat?.inProgress || 0,
      overdue: stat?.overdue || 0,
      completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
    };
  });

  const memberStatMap = new Map(
    memberStats.map((item) => [item._id?.toString(), item])
  );
  const memberWorkload = members.map((member) => {
    const userDoc = member.userId as unknown as {
      _id: mongoose.Types.ObjectId;
      name: string;
      email: string;
      profilePicture?: string | null;
    };
    const roleDoc = member.role as unknown as { name?: string };
    const stat = memberStatMap.get(userDoc?._id?.toString());
    const assigned = stat?.assigned || 0;
    const completed = stat?.completed || 0;
    return {
      userId: userDoc?._id?.toString() || "",
      name: userDoc?.name || "Member",
      email: userDoc?.email || "",
      role: roleDoc?.name || "MEMBER",
      assigned,
      completed,
      inProgress: stat?.inProgress || 0,
      completionRate:
        assigned > 0 ? Math.round((completed / assigned) * 100) : 0,
    };
  });

  const sprintStatMap = new Map(
    sprintStats.map((item) => [item._id?.toString(), item])
  );
  const sprintVelocity = sprints.map((sp) => {
    const stat = sprintStatMap.get(sp._id.toString());
    return {
      sprintId: sp._id.toString(),
      name: sp.name,
      status: sp.status,
      planned: stat?.planned || 0,
      completed: stat?.completed || 0,
    };
  });

  return {
    reports: {
      overview: analyticsRes.analytics,
      projectBreakdown,
      memberWorkload,
      sprintVelocity,
    },
  };
};
