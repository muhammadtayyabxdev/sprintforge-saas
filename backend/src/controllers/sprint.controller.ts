import { Request, Response } from "express";
import { asyncHandler } from "../middlewares/asyncHandler.middleware";
import { HTTPSTATUS } from "../config/http.config";
import { Permissions } from "../enums/role.enum";
import { getMemberRoleInWorkspace } from "../services/member.service";
import { roleGuard } from "../utils/roleGuard";
import { workspaceIdSchema } from "../validation/workspace.validation";
import {
  assignTaskToSprintSchema,
  createSprintSchema,
  sprintIdSchema,
  updateSprintSchema,
  updateSprintStatusSchema,
} from "../validation/sprint.validation";
import {
  assignTaskToSprintService,
  createSprintService,
  deleteSprintService,
  getWorkspaceSprintsService,
  updateSprintService,
  updateSprintStatusService,
} from "../services/sprint.service";
import { logActivity } from "../services/activity.service";
import { ActivityActionEnum } from "../models/activity-log.model";
import { emitWorkspaceEvent } from "../config/socket.config";
import { createNotification } from "../services/notification.service";
import { NotificationTypeEnum } from "../models/notification.model";

export const createSprintController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);
    const body = createSprintSchema.parse(req.body);

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.CREATE_PROJECT, Permissions.EDIT_TASK]);

    const { sprint } = await createSprintService(workspaceId, userId, body);

    await logActivity({
      workspaceId,
      actorId: userId,
      action: ActivityActionEnum.SPRINT_CREATED,
      entityType: "SPRINT",
      entityId: sprint._id.toString(),
      summary: `Created sprint "${sprint.name}"`,
    });

    emitWorkspaceEvent(workspaceId, "sprint:updated", {
      type: "created",
      sprintId: sprint._id.toString(),
    });

    return res.status(HTTPSTATUS.CREATED).json({
      message: "Sprint created successfully",
      sprint,
    });
  }
);

export const getWorkspaceSprintsController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.VIEW_ONLY]);

    const { sprints } = await getWorkspaceSprintsService(workspaceId);

    return res.status(HTTPSTATUS.OK).json({
      message: "Sprints retrieved successfully",
      sprints,
    });
  }
);

export const updateSprintController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    const sprintId = sprintIdSchema.parse(req.params.sprintId);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);
    const body = updateSprintSchema.parse(req.body);

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.EDIT_PROJECT, Permissions.EDIT_TASK]);

    const { sprint } = await updateSprintService(workspaceId, sprintId, body);

    emitWorkspaceEvent(workspaceId, "sprint:updated", {
      type: "updated",
      sprintId,
    });

    return res.status(HTTPSTATUS.OK).json({
      message: "Sprint updated successfully",
      sprint,
    });
  }
);

export const updateSprintStatusController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    const actorName = req.user?.name || "A teammate";
    const sprintId = sprintIdSchema.parse(req.params.sprintId);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);
    const { status } = updateSprintStatusSchema.parse(req.body);

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.EDIT_PROJECT, Permissions.EDIT_TASK]);

    const { sprint, movedToBacklogCount, memberUserIds } =
      await updateSprintStatusService(workspaceId, sprintId, status);

    const action =
      status === "ACTIVE"
        ? ActivityActionEnum.SPRINT_STARTED
        : status === "COMPLETED"
        ? ActivityActionEnum.SPRINT_COMPLETED
        : ActivityActionEnum.SPRINT_CREATED;

    await logActivity({
      workspaceId,
      actorId: userId,
      action,
      entityType: "SPRINT",
      entityId: sprintId,
      summary:
        status === "COMPLETED"
          ? `Completed sprint "${sprint.name}" (${movedToBacklogCount} unfinished moved to backlog)`
          : `Updated sprint "${sprint.name}" to ${status}`,
    });

    for (const memberId of memberUserIds) {
      await createNotification({
        recipientId: memberId,
        actorId: userId,
        workspaceId,
        type: NotificationTypeEnum.SPRINT_UPDATED,
        title: `Sprint ${status.toLowerCase()}`,
        message: `${actorName} marked "${sprint.name}" as ${status}.`,
        entityId: sprintId,
        allowSelf: true,
      });
    }

    emitWorkspaceEvent(workspaceId, "sprint:updated", {
      type: "status_changed",
      sprintId,
      status,
    });
    emitWorkspaceEvent(workspaceId, "task:changed", {
      type: "sprint_rollover",
      sprintId,
    });

    return res.status(HTTPSTATUS.OK).json({
      message: "Sprint status updated successfully",
      sprint,
      movedToBacklogCount,
    });
  }
);

export const assignTaskToSprintController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    const sprintId = sprintIdSchema.parse(req.params.sprintId);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);
    const { taskId, assign } = assignTaskToSprintSchema.parse(req.body);

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.EDIT_TASK]);

    const { task } = await assignTaskToSprintService(
      workspaceId,
      sprintId,
      taskId,
      assign
    );

    emitWorkspaceEvent(workspaceId, "sprint:updated", {
      type: "task_reassigned",
      sprintId,
      taskId,
    });
    emitWorkspaceEvent(workspaceId, "task:changed", {
      type: "updated",
      taskId,
    });

    return res.status(HTTPSTATUS.OK).json({
      message: assign ? "Task added to sprint" : "Task moved to backlog",
      task,
    });
  }
);

export const deleteSprintController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    const sprintId = sprintIdSchema.parse(req.params.sprintId);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.DELETE_PROJECT]);

    const { sprint } = await deleteSprintService(workspaceId, sprintId);

    await logActivity({
      workspaceId,
      actorId: userId,
      action: ActivityActionEnum.SPRINT_DELETED,
      entityType: "SPRINT",
      entityId: sprintId,
      summary: `Deleted sprint "${sprint.name}"`,
    });

    emitWorkspaceEvent(workspaceId, "sprint:updated", {
      type: "deleted",
      sprintId,
    });
    emitWorkspaceEvent(workspaceId, "task:changed", {
      type: "sprint_deleted",
      sprintId,
    });

    return res.status(HTTPSTATUS.OK).json({
      message: "Sprint deleted successfully",
    });
  }
);
