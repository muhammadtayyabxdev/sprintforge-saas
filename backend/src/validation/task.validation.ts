import { z } from "zod";
import { TaskPriorityEnum, TaskStatusEnum } from "../enums/task.enum";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const titleSchema = z.string().trim().min(1).max(255);
export const descriptionSchema = z.string().trim().max(2000).optional();

export const assignedToSchema = z
  .string()
  .trim()
  .regex(objectIdRegex, "Invalid assignee ID format")
  .nullable()
  .optional();

export const sprintRefSchema = z
  .string()
  .trim()
  .regex(objectIdRegex, "Invalid sprint ID format")
  .nullable()
  .optional();

export const prioritySchema = z.enum(
  Object.values(TaskPriorityEnum) as [string, ...string[]]
);

export const statusSchema = z.enum(
  Object.values(TaskStatusEnum) as [string, ...string[]]
);

export const dueDateSchema = z
  .string()
  .trim()
  .nullable()
  .optional()
  .refine(
    (val) => {
      return !val || !isNaN(Date.parse(val));
    },
    {
      message: "Invalid date format. Please provide a valid date string.",
    }
  );

export const taskIdSchema = z
  .string()
  .trim()
  .regex(objectIdRegex, "Invalid task ID format");

export const subtaskIdSchema = z
  .string()
  .trim()
  .regex(objectIdRegex, "Invalid subtask ID format");

export const commentIdSchema = z
  .string()
  .trim()
  .regex(objectIdRegex, "Invalid comment ID format");

export const attachmentIdSchema = z
  .string()
  .trim()
  .regex(objectIdRegex, "Invalid attachment ID format");

export const createTaskSchema = z.object({
  title: titleSchema,
  description: descriptionSchema,
  priority: prioritySchema,
  status: statusSchema,
  assignedTo: assignedToSchema,
  dueDate: dueDateSchema,
  sprint: sprintRefSchema,
});

export const updateTaskSchema = z.object({
  title: titleSchema,
  description: descriptionSchema,
  priority: prioritySchema,
  status: statusSchema,
  assignedTo: assignedToSchema,
  dueDate: dueDateSchema,
  sprint: sprintRefSchema,
});

export const updateTaskStatusSchema = z.object({
  status: statusSchema,
});

export const createSubtaskSchema = z.object({
  title: z.string().trim().min(1, "Subtask title is required").max(200),
});

export const toggleSubtaskSchema = z.object({
  completed: z.boolean(),
});

export const createCommentSchema = z.object({
  content: z.string().trim().min(1, "Comment cannot be empty").max(2000),
});
