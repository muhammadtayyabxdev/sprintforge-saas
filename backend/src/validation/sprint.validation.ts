import { z } from "zod";
import { SprintStatusEnum } from "../models/sprint.model";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const sprintIdSchema = z
  .string()
  .trim()
  .regex(objectIdRegex, "Invalid sprint ID format");

export const createSprintSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Sprint name must be at least 2 characters")
      .max(120),
    goal: z.string().trim().max(500).optional(),
    projectId: z
      .string()
      .trim()
      .regex(objectIdRegex, "Invalid project ID format")
      .nullable()
      .optional(),
    startDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
      message: "Invalid start date",
    }),
    endDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
      message: "Invalid end date",
    }),
  })
  .refine((data) => new Date(data.endDate) >= new Date(data.startDate), {
    message: "End date must be on or after start date",
    path: ["endDate"],
  });

export const updateSprintSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    goal: z.string().trim().max(500).optional(),
    startDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
      message: "Invalid start date",
    }),
    endDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
      message: "Invalid end date",
    }),
  })
  .refine((data) => new Date(data.endDate) >= new Date(data.startDate), {
    message: "End date must be on or after start date",
    path: ["endDate"],
  });

export const updateSprintStatusSchema = z.object({
  status: z.enum([
    SprintStatusEnum.PLANNING,
    SprintStatusEnum.ACTIVE,
    SprintStatusEnum.COMPLETED,
  ]),
});

export const assignTaskToSprintSchema = z.object({
  taskId: z.string().trim().regex(objectIdRegex, "Invalid task ID format"),
  assign: z.boolean().default(true),
});
