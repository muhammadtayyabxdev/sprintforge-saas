import { z } from "zod";

export const nameSchema = z
  .string()
  .trim()
  .min(1, { message: "Name is required" })
  .max(255);

export const descriptionSchema = z.string().trim().optional();

const objectIdSchema = (label: string) =>
  z
    .string()
    .trim()
    .regex(/^[0-9a-fA-F]{24}$/, { message: `Invalid ${label} ID format` });

export const workspaceIdSchema = objectIdSchema("workspace");
export const memberIdSchema = objectIdSchema("member");

export const changeRoleSchema = z.object({
  roleId: objectIdSchema("role"),
  memberId: objectIdSchema("member"),
});

export const createWorkspaceSchema = z.object({
  name: nameSchema,
  description: descriptionSchema,
});

export const updateWorkspaceSchema = z.object({
  name: nameSchema,
  description: descriptionSchema,
});
