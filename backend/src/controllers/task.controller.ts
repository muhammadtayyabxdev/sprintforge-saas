import { Request, Response } from "express";
import { asyncHandler } from "../middlewares/asyncHandler.middleware";
import {
  attachmentIdSchema,
  commentIdSchema,
  createCommentSchema,
  createSubtaskSchema,
  createTaskSchema,
  subtaskIdSchema,
  taskIdSchema,
  toggleSubtaskSchema,
  updateTaskSchema,
  updateTaskStatusSchema,
} from "../validation/task.validation";
import { projectIdSchema } from "../validation/project.validation";
import { workspaceIdSchema } from "../validation/workspace.validation";
import { Permissions } from "../enums/role.enum";
import { getMemberRoleInWorkspace } from "../services/member.service";
import { roleGuard } from "../utils/roleGuard";
import {
  addSubtaskService,
  addTaskAttachmentService,
  createTaskCommentService,
  createTaskService,
  deleteSubtaskService,
  deleteTaskAttachmentService,
  deleteTaskCommentService,
  deleteTaskService,
  getAllTasksService,
  getTaskAttachmentForDownloadService,
  getTaskByIdService,
  getTaskCommentsService,
  toggleSubtaskService,
  updateTaskService,
  updateTaskStatusService,
} from "../services/task.service";
import { BadRequestException } from "../utils/appError";
import { HTTPSTATUS } from "../config/http.config";
import { logActivity } from "../services/activity.service";
import { ActivityActionEnum } from "../models/activity-log.model";
import { emitWorkspaceEvent } from "../config/socket.config";
import { createNotification } from "../services/notification.service";
import { NotificationTypeEnum } from "../models/notification.model";

export const createTaskController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    const actorName = req.user?.name || "A teammate";

    const body = createTaskSchema.parse(req.body);
    const projectId = projectIdSchema.parse(req.params.projectId);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.CREATE_TASK]);

    const { task } = await createTaskService(
      workspaceId,
      projectId,
      userId,
      body
    );

    await logActivity({
      workspaceId,
      actorId: userId,
      action: ActivityActionEnum.TASK_CREATED,
      entityType: "TASK",
      entityId: task._id.toString(),
      summary: `Created task "${task.title}" (${task.taskCode})`,
    });

    if (task.assignedTo) {
      await createNotification({
        recipientId: task.assignedTo.toString(),
        actorId: userId,
        workspaceId,
        type: NotificationTypeEnum.TASK_ASSIGNED,
        title: "New task assigned",
        message: `${actorName} assigned "${task.title}" (${task.taskCode}) to you.`,
        entityId: task._id.toString(),
      });
    }

    emitWorkspaceEvent(workspaceId, "task:changed", {
      type: "created",
      taskId: task._id.toString(),
      projectId,
    });

    return res.status(HTTPSTATUS.OK).json({
      message: "Task created successfully",
      task,
    });
  }
);

export const updateTaskController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    const actorName = req.user?.name || "A teammate";

    const body = updateTaskSchema.parse(req.body);

    const taskId = taskIdSchema.parse(req.params.id);
    const projectId = projectIdSchema.parse(req.params.projectId);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.EDIT_TASK]);

    const { updatedTask } = await updateTaskService(
      workspaceId,
      projectId,
      taskId,
      body
    );

    await logActivity({
      workspaceId,
      actorId: userId,
      action: ActivityActionEnum.TASK_UPDATED,
      entityType: "TASK",
      entityId: updatedTask._id.toString(),
      summary: `Updated task "${updatedTask.title}"`,
    });

    if (updatedTask.assignedTo) {
      await createNotification({
        recipientId: updatedTask.assignedTo.toString(),
        actorId: userId,
        workspaceId,
        type: NotificationTypeEnum.TASK_ASSIGNED,
        title: "Task updated",
        message: `${actorName} updated "${updatedTask.title}".`,
        entityId: updatedTask._id.toString(),
      });
    }

    emitWorkspaceEvent(workspaceId, "task:changed", {
      type: "updated",
      taskId: updatedTask._id.toString(),
      projectId,
    });

    return res.status(HTTPSTATUS.OK).json({
      message: "Task updated successfully",
      task: updatedTask,
    });
  }
);

export const updateTaskStatusController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    const actorName = req.user?.name || "A teammate";

    const { status } = updateTaskStatusSchema.parse(req.body);
    const taskId = taskIdSchema.parse(req.params.id);
    const projectId = projectIdSchema.parse(req.params.projectId);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.EDIT_TASK]);

    const { updatedTask } = await updateTaskStatusService(
      workspaceId,
      projectId,
      taskId,
      status
    );

    await logActivity({
      workspaceId,
      actorId: userId,
      action: ActivityActionEnum.TASK_STATUS_CHANGED,
      entityType: "TASK",
      entityId: updatedTask._id.toString(),
      summary: `Moved "${updatedTask.title}" to ${status.replace("_", " ")}`,
      metadata: { status },
    });

    if (updatedTask.assignedTo) {
      await createNotification({
        recipientId: updatedTask.assignedTo.toString(),
        actorId: userId,
        workspaceId,
        type: NotificationTypeEnum.TASK_STATUS_CHANGED,
        title: "Task status changed",
        message: `${actorName} moved "${updatedTask.title}" to ${status.replace(
          "_",
          " "
        )}.`,
        entityId: updatedTask._id.toString(),
      });
    }

    emitWorkspaceEvent(workspaceId, "task:changed", {
      type: "status_changed",
      taskId: updatedTask._id.toString(),
      projectId,
      status,
    });

    return res.status(HTTPSTATUS.OK).json({
      message: "Task status updated successfully",
      task: updatedTask,
    });
  }
);

export const getAllTasksController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;

    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);

    const filters = {
      projectId: req.query.projectId as string | undefined,
      sprintId: req.query.sprintId as string | undefined,
      status: req.query.status
        ? (req.query.status as string)?.split(",")
        : undefined,
      priority: req.query.priority
        ? (req.query.priority as string)?.split(",")
        : undefined,
      assignedTo: req.query.assignedTo
        ? (req.query.assignedTo as string)?.split(",")
        : undefined,
      keyword: req.query.keyword as string | undefined,
      dueDate: req.query.dueDate as string | undefined,
    };

    const rawPageSize = parseInt(req.query.pageSize as string, 10) || 10;
    const rawPageNumber = parseInt(req.query.pageNumber as string, 10) || 1;
    const pagination = {
      pageSize: Math.min(Math.max(rawPageSize, 1), 100),
      pageNumber: Math.max(rawPageNumber, 1),
    };

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.VIEW_ONLY]);

    const result = await getAllTasksService(workspaceId, filters, pagination);

    return res.status(HTTPSTATUS.OK).json({
      message: "All tasks fetched successfully",
      ...result,
    });
  }
);

export const getTaskByIdController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;

    const taskId = taskIdSchema.parse(req.params.id);
    const projectId = projectIdSchema.parse(req.params.projectId);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.VIEW_ONLY]);

    const task = await getTaskByIdService(workspaceId, projectId, taskId);

    return res.status(HTTPSTATUS.OK).json({
      message: "Task fetched successfully",
      task,
    });
  }
);

export const deleteTaskController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;

    const taskId = taskIdSchema.parse(req.params.id);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.DELETE_TASK]);

    const deletedTask = await deleteTaskService(workspaceId, taskId);

    await logActivity({
      workspaceId,
      actorId: userId,
      action: ActivityActionEnum.TASK_DELETED,
      entityType: "TASK",
      entityId: taskId,
      summary: `Deleted task "${deletedTask.title}"`,
    });
    emitWorkspaceEvent(workspaceId, "task:changed", {
      type: "deleted",
      taskId,
    });

    return res.status(HTTPSTATUS.OK).json({
      message: "Task deleted successfully",
    });
  }
);

export const addSubtaskController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    const taskId = taskIdSchema.parse(req.params.id);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);
    const { title } = createSubtaskSchema.parse(req.body);

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.EDIT_TASK]);

    const { task } = await addSubtaskService(workspaceId, taskId, title);

    emitWorkspaceEvent(workspaceId, "task:changed", {
      type: "subtask_added",
      taskId,
    });

    return res.status(HTTPSTATUS.CREATED).json({
      message: "Subtask added successfully",
      task,
    });
  }
);

export const toggleSubtaskController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    const taskId = taskIdSchema.parse(req.params.id);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);
    const subtaskId = subtaskIdSchema.parse(req.params.subtaskId);
    const { completed } = toggleSubtaskSchema.parse(req.body);

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.EDIT_TASK]);

    const { task } = await toggleSubtaskService(
      workspaceId,
      taskId,
      subtaskId,
      completed
    );

    emitWorkspaceEvent(workspaceId, "task:changed", {
      type: "subtask_toggled",
      taskId,
    });

    return res.status(HTTPSTATUS.OK).json({
      message: "Subtask updated successfully",
      task,
    });
  }
);

export const deleteSubtaskController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    const taskId = taskIdSchema.parse(req.params.id);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);
    const subtaskId = subtaskIdSchema.parse(req.params.subtaskId);

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.EDIT_TASK]);

    const { task } = await deleteSubtaskService(
      workspaceId,
      taskId,
      subtaskId
    );

    emitWorkspaceEvent(workspaceId, "task:changed", {
      type: "subtask_deleted",
      taskId,
    });

    return res.status(HTTPSTATUS.OK).json({
      message: "Subtask removed successfully",
      task,
    });
  }
);

export const getTaskCommentsController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    const taskId = taskIdSchema.parse(req.params.id);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.VIEW_ONLY]);

    const { comments } = await getTaskCommentsService(workspaceId, taskId);

    return res.status(HTTPSTATUS.OK).json({
      message: "Comments fetched successfully",
      comments,
    });
  }
);

export const createTaskCommentController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    const actorName = req.user?.name || "A teammate";
    const taskId = taskIdSchema.parse(req.params.id);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);
    const { content } = createCommentSchema.parse(req.body);

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.VIEW_ONLY]);

    const { comment, task } = await createTaskCommentService(
      workspaceId,
      taskId,
      userId,
      content
    );

    const recipients = new Set<string>();
    if (task.assignedTo) recipients.add(task.assignedTo.toString());
    if (task.createdBy) recipients.add(task.createdBy.toString());

    for (const recipientId of recipients) {
      await createNotification({
        recipientId,
        actorId: userId,
        workspaceId,
        type: NotificationTypeEnum.TASK_COMMENTED,
        title: `New comment on ${task.taskCode}`,
        message: `${actorName}: "${content.slice(0, 100)}"`,
        entityId: task._id.toString(),
      });
    }

    emitWorkspaceEvent(workspaceId, "task:comment", {
      taskId,
      commentId: comment._id.toString(),
    });

    return res.status(HTTPSTATUS.CREATED).json({
      message: "Comment posted successfully",
      comment,
    });
  }
);

export const deleteTaskCommentController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    const taskId = taskIdSchema.parse(req.params.id);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);
    const commentId = commentIdSchema.parse(req.params.commentId);

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);

    await deleteTaskCommentService(
      workspaceId,
      taskId,
      commentId,
      userId,
      role
    );

    emitWorkspaceEvent(workspaceId, "task:comment", {
      taskId,
      commentId,
      deleted: true,
    });

    return res.status(HTTPSTATUS.OK).json({
      message: "Comment deleted successfully",
    });
  }
);

export const addTaskAttachmentController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    const taskId = taskIdSchema.parse(req.params.id);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.EDIT_TASK]);

    if (!req.file) {
      throw new BadRequestException("No file uploaded.");
    }

    const { task } = await addTaskAttachmentService(
      workspaceId,
      taskId,
      userId,
      req.file
    );

    emitWorkspaceEvent(workspaceId, "task:changed", {
      type: "attachment_added",
      taskId,
    });

    return res.status(HTTPSTATUS.CREATED).json({
      message: "Attachment uploaded successfully",
      task,
    });
  }
);

export const downloadTaskAttachmentController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    const taskId = taskIdSchema.parse(req.params.id);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);
    const attachmentId = attachmentIdSchema.parse(req.params.attachmentId);

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.VIEW_ONLY]);

    const { attachment, filePath } = await getTaskAttachmentForDownloadService(
      workspaceId,
      taskId,
      attachmentId
    );

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${attachment.originalName}"`
    );
    res.setHeader("Content-Type", attachment.mimeType);
    res.setHeader("X-Content-Type-Options", "nosniff");

    return res.sendFile(filePath);
  }
);

export const deleteTaskAttachmentController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    const taskId = taskIdSchema.parse(req.params.id);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);
    const attachmentId = attachmentIdSchema.parse(req.params.attachmentId);

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.EDIT_TASK]);

    const { task } = await deleteTaskAttachmentService(
      workspaceId,
      taskId,
      attachmentId
    );

    emitWorkspaceEvent(workspaceId, "task:changed", {
      type: "attachment_deleted",
      taskId,
    });

    return res.status(HTTPSTATUS.OK).json({
      message: "Attachment deleted successfully",
      task,
    });
  }
);
