import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { TaskPriorityEnum, TaskStatusEnum } from "../enums/task.enum";
import { Roles } from "../enums/role.enum";
import MemberModel from "../models/member.model";
import ProjectModel from "../models/project.model";
import SprintModel from "../models/sprint.model";
import TaskCommentModel from "../models/task-comment.model";
import TaskModel from "../models/task.model";
import {
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
} from "../utils/appError";
import { escapeRegex } from "../utils/regex";
import { validateAttachmentBuffer } from "../utils/file-validator";

const UPLOADS_DIR = path.resolve(process.cwd(), "uploads");

export const createTaskService = async (
  workspaceId: string,
  projectId: string,
  userId: string,
  body: {
    title: string;
    description?: string;
    priority: string;
    status: string;
    assignedTo?: string | null;
    dueDate?: string | null;
    sprint?: string | null;
  }
) => {
  const { title, description, priority, status, assignedTo, dueDate, sprint } =
    body;

  const project = await ProjectModel.findById(projectId);

  if (!project || project.workspace.toString() !== workspaceId.toString()) {
    throw new NotFoundException(
      "Project not found or does not belong to this workspace"
    );
  }

  if (assignedTo) {
    const isAssignedUserMember = await MemberModel.exists({
      userId: assignedTo,
      workspaceId,
    });

    if (!isAssignedUserMember) {
      throw new BadRequestException(
        "Assigned user is not a member of this workspace."
      );
    }
  }

  if (sprint) {
    const sprintExists = await SprintModel.exists({
      _id: sprint,
      workspace: workspaceId,
    });
    if (!sprintExists) {
      throw new BadRequestException("Sprint does not belong to this workspace.");
    }
  }

  const task = new TaskModel({
    title,
    description,
    priority: priority || TaskPriorityEnum.MEDIUM,
    status: status || TaskStatusEnum.TODO,
    assignedTo: assignedTo || null,
    sprint: sprint || null,
    createdBy: userId,
    workspace: workspaceId,
    project: projectId,
    dueDate: dueDate ? new Date(dueDate) : null,
  });

  await task.save();

  return { task };
};

export const updateTaskService = async (
  workspaceId: string,
  projectId: string,
  taskId: string,
  body: {
    title: string;
    description?: string;
    priority: string;
    status: string;
    assignedTo?: string | null;
    dueDate?: string | null;
    sprint?: string | null;
  }
) => {
  const project = await ProjectModel.findById(projectId);

  if (!project || project.workspace.toString() !== workspaceId.toString()) {
    throw new NotFoundException(
      "Project not found or does not belong to this workspace"
    );
  }

  const task = await TaskModel.findById(taskId);

  if (
    !task ||
    task.project.toString() !== projectId.toString() ||
    task.workspace.toString() !== workspaceId.toString()
  ) {
    throw new NotFoundException(
      "Task not found or does not belong to this project"
    );
  }

  if (body.assignedTo) {
    const isAssignedUserMember = await MemberModel.exists({
      userId: body.assignedTo,
      workspaceId,
    });
    if (!isAssignedUserMember) {
      throw new BadRequestException(
        "Assigned user is not a member of this workspace."
      );
    }
  }

  if (body.sprint) {
    const sprintExists = await SprintModel.exists({
      _id: body.sprint,
      workspace: workspaceId,
    });
    if (!sprintExists) {
      throw new BadRequestException("Sprint does not belong to this workspace.");
    }
  }

  const updatedTask = await TaskModel.findByIdAndUpdate(
    taskId,
    {
      ...body,
      assignedTo: body.assignedTo ?? null,
      sprint: body.sprint !== undefined ? body.sprint : task.sprint ?? null,
      dueDate: body.dueDate ? new Date(body.dueDate) : null,
    },
    { new: true }
  );

  if (!updatedTask) {
    throw new BadRequestException("Failed to update task");
  }

  return { updatedTask };
};

export const updateTaskStatusService = async (
  workspaceId: string,
  projectId: string,
  taskId: string,
  status: string
) => {
  const task = await TaskModel.findOneAndUpdate(
    {
      _id: taskId,
      project: projectId,
      workspace: workspaceId,
    },
    { status },
    { new: true }
  );

  if (!task) {
    throw new NotFoundException(
      "Task not found or does not belong to this project and workspace"
    );
  }

  return { updatedTask: task };
};

export const getAllTasksService = async (
  workspaceId: string,
  filters: {
    projectId?: string;
    sprintId?: string;
    status?: string[];
    priority?: string[];
    assignedTo?: string[];
    keyword?: string;
    dueDate?: string;
  },
  pagination: {
    pageSize: number;
    pageNumber: number;
  }
) => {
  const query: Record<string, any> = {
    workspace: workspaceId,
  };

  if (filters.projectId) {
    query.project = filters.projectId;
  }

  if (filters.sprintId) {
    query.sprint = filters.sprintId === "backlog" ? null : filters.sprintId;
  }

  if (filters.status && filters.status?.length > 0) {
    query.status = { $in: filters.status };
  }

  if (filters.priority && filters.priority?.length > 0) {
    query.priority = { $in: filters.priority };
  }

  if (filters.assignedTo && filters.assignedTo?.length > 0) {
    query.assignedTo = { $in: filters.assignedTo };
  }

  if (filters.keyword && filters.keyword.trim() !== "") {
    query.title = {
      $regex: escapeRegex(filters.keyword.trim()),
      $options: "i",
    };
  }

  if (filters.dueDate) {
    const startOfDay = new Date(filters.dueDate);
    startOfDay.setUTCHours(0, 0, 0, 0);
    const endOfDay = new Date(filters.dueDate);
    endOfDay.setUTCHours(23, 59, 59, 999);
    if (!isNaN(startOfDay.getTime())) {
      query.dueDate = { $gte: startOfDay, $lte: endOfDay };
    }
  }

  const { pageSize, pageNumber } = pagination;
  const skip = (pageNumber - 1) * pageSize;

  const [tasks, totalCount] = await Promise.all([
    TaskModel.find(query)
      .skip(skip)
      .limit(pageSize)
      .sort({ createdAt: -1 })
      .populate("assignedTo", "_id name profilePicture -password")
      .populate("project", "_id emoji name")
      .populate("sprint", "_id name status startDate endDate"),
    TaskModel.countDocuments(query),
  ]);

  const totalPages = Math.ceil(totalCount / pageSize);

  return {
    tasks,
    pagination: {
      pageSize,
      pageNumber,
      totalCount,
      totalPages,
      skip,
    },
  };
};

export const getTaskByIdService = async (
  workspaceId: string,
  projectId: string,
  taskId: string
) => {
  const project = await ProjectModel.findById(projectId);

  if (!project || project.workspace.toString() !== workspaceId.toString()) {
    throw new NotFoundException(
      "Project not found or does not belong to this workspace"
    );
  }

  const task = await TaskModel.findOne({
    _id: taskId,
    workspace: workspaceId,
    project: projectId,
  })
    .populate("assignedTo", "_id name profilePicture -password")
    .populate("project", "_id emoji name")
    .populate("sprint", "_id name status startDate endDate");

  if (!task) {
    throw new NotFoundException("Task not found.");
  }

  return task;
};

export const deleteTaskService = async (
  workspaceId: string,
  taskId: string
) => {
  const task = await TaskModel.findOneAndDelete({
    _id: taskId,
    workspace: workspaceId,
  });

  if (!task) {
    throw new NotFoundException(
      "Task not found or does not belong to the specified workspace"
    );
  }

  for (const att of task.attachments || []) {
    const filePath = path.resolve(UPLOADS_DIR, path.basename(att.storedName));
    if (filePath.startsWith(UPLOADS_DIR)) {
      await fs.unlink(filePath).catch(() => {});
    }
  }

  await TaskCommentModel.deleteMany({ task: taskId, workspace: workspaceId });

  return task;
};

export const addSubtaskService = async (
  workspaceId: string,
  taskId: string,
  title: string
) => {
  const task = await TaskModel.findOneAndUpdate(
    { _id: taskId, workspace: workspaceId },
    { $push: { subtasks: { title, completed: false, createdAt: new Date() } } },
    { new: true }
  );

  if (!task) {
    throw new NotFoundException("Task not found in this workspace");
  }

  return { task };
};

export const toggleSubtaskService = async (
  workspaceId: string,
  taskId: string,
  subtaskId: string,
  completed: boolean
) => {
  const task = await TaskModel.findOneAndUpdate(
    {
      _id: taskId,
      workspace: workspaceId,
      "subtasks._id": subtaskId,
    },
    { $set: { "subtasks.$.completed": completed } },
    { new: true }
  );

  if (!task) {
    throw new NotFoundException("Task or subtask not found in this workspace");
  }

  return { task };
};

export const deleteSubtaskService = async (
  workspaceId: string,
  taskId: string,
  subtaskId: string
) => {
  const task = await TaskModel.findOneAndUpdate(
    {
      _id: taskId,
      workspace: workspaceId,
    },
    { $pull: { subtasks: { _id: subtaskId } } },
    { new: true }
  );

  if (!task) {
    throw new NotFoundException("Task not found in this workspace");
  }

  return { task };
};

export const getTaskCommentsService = async (
  workspaceId: string,
  taskId: string
) => {
  const taskExists = await TaskModel.exists({
    _id: taskId,
    workspace: workspaceId,
  });
  if (!taskExists) {
    throw new NotFoundException("Task not found in this workspace");
  }

  const comments = await TaskCommentModel.find({
    task: taskId,
    workspace: workspaceId,
  })
    .sort({ createdAt: 1 })
    .populate("author", "_id name email profilePicture -password")
    .lean();

  return { comments };
};

export const createTaskCommentService = async (
  workspaceId: string,
  taskId: string,
  authorId: string,
  content: string
) => {
  const task = await TaskModel.findOne({
    _id: taskId,
    workspace: workspaceId,
  });

  if (!task) {
    throw new NotFoundException("Task not found in this workspace");
  }

  const comment = await TaskCommentModel.create({
    task: taskId,
    workspace: workspaceId,
    author: authorId,
    content,
  });

  await comment.populate("author", "_id name email profilePicture -password");

  return { comment, task };
};

export const deleteTaskCommentService = async (
  workspaceId: string,
  taskId: string,
  commentId: string,
  userId: string,
  role: string
) => {
  const comment = await TaskCommentModel.findOne({
    _id: commentId,
    task: taskId,
    workspace: workspaceId,
  });

  if (!comment) {
    throw new NotFoundException("Comment not found");
  }

  const isAuthor = comment.author.toString() === userId.toString();
  const isModerator = role === Roles.OWNER || role === Roles.ADMIN;

  if (!isAuthor && !isModerator) {
    throw new UnauthorizedException(
      "You can only delete your own comments"
    );
  }

  await comment.deleteOne();
};

export const addTaskAttachmentService = async (
  workspaceId: string,
  taskId: string,
  userId: string,
  file: Express.Multer.File
) => {
  const task = await TaskModel.findOne({ _id: taskId, workspace: workspaceId });
  if (!task) {
    throw new NotFoundException("Task not found in this workspace");
  }

  if ((task.attachments || []).length >= 10) {
    throw new BadRequestException("Maximum 10 attachments allowed per task.");
  }

  const { mimeType, safeExt, sanitizedName } = validateAttachmentBuffer(
    file.buffer,
    file.originalname
  );

  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  const storedName = `${crypto.randomBytes(16).toString("hex")}.${safeExt}`;
  const targetPath = path.resolve(UPLOADS_DIR, storedName);

  if (!targetPath.startsWith(UPLOADS_DIR)) {
    throw new BadRequestException("Invalid upload target path.");
  }

  await fs.writeFile(targetPath, file.buffer);

  task.attachments.push({
    originalName: sanitizedName,
    storedName,
    mimeType,
    size: file.size,
    uploadedBy: userId as unknown as any,
    createdAt: new Date(),
  });

  await task.save();

  const updated = await TaskModel.findById(task._id)
    .populate("assignedTo", "_id name profilePicture -password")
    .populate("project", "_id emoji name")
    .populate("sprint", "_id name status startDate endDate");

  return { task: updated };
};

export const getTaskAttachmentForDownloadService = async (
  workspaceId: string,
  taskId: string,
  attachmentId: string
) => {
  const task = await TaskModel.findOne({
    _id: taskId,
    workspace: workspaceId,
  }).lean();

  if (!task) {
    throw new NotFoundException("Task not found in this workspace");
  }

  const attachment = (task.attachments || []).find(
    (att) => att._id?.toString() === attachmentId
  );

  if (!attachment) {
    throw new NotFoundException("Attachment not found");
  }

  const safeStored = path.basename(attachment.storedName);
  const filePath = path.resolve(UPLOADS_DIR, safeStored);
  if (!filePath.startsWith(UPLOADS_DIR)) {
    throw new BadRequestException("Invalid attachment path");
  }

  try {
    await fs.access(filePath);
  } catch {
    throw new NotFoundException("Attachment file no longer exists on server");
  }

  return { attachment, filePath };
};

export const deleteTaskAttachmentService = async (
  workspaceId: string,
  taskId: string,
  attachmentId: string
) => {
  const task = await TaskModel.findOne({ _id: taskId, workspace: workspaceId });
  if (!task) {
    throw new NotFoundException("Task not found in this workspace");
  }

  const attachment = (task.attachments || []).find(
    (att) => att._id?.toString() === attachmentId
  );
  if (!attachment) {
    throw new NotFoundException("Attachment not found");
  }

  const filePath = path.resolve(
    UPLOADS_DIR,
    path.basename(attachment.storedName)
  );
  if (filePath.startsWith(UPLOADS_DIR)) {
    await fs.unlink(filePath).catch(() => {});
  }

  const updatedTask = await TaskModel.findOneAndUpdate(
    { _id: taskId, workspace: workspaceId },
    { $pull: { attachments: { _id: attachmentId } } },
    { new: true }
  )
    .populate("assignedTo", "_id name profilePicture -password")
    .populate("project", "_id emoji name")
    .populate("sprint", "_id name status startDate endDate");

  return { task: updatedTask };
};
