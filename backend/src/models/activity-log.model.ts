import mongoose, { Document, Schema } from "mongoose";

export const ActivityActionEnum = {
  TASK_CREATED: "TASK_CREATED",
  TASK_UPDATED: "TASK_UPDATED",
  TASK_STATUS_CHANGED: "TASK_STATUS_CHANGED",
  TASK_DELETED: "TASK_DELETED",
  PROJECT_CREATED: "PROJECT_CREATED",
  PROJECT_UPDATED: "PROJECT_UPDATED",
  PROJECT_DELETED: "PROJECT_DELETED",
  SPRINT_CREATED: "SPRINT_CREATED",
  SPRINT_STARTED: "SPRINT_STARTED",
  SPRINT_COMPLETED: "SPRINT_COMPLETED",
  SPRINT_DELETED: "SPRINT_DELETED",
  WORKSPACE_UPDATED: "WORKSPACE_UPDATED",
  MEMBER_JOINED: "MEMBER_JOINED",
  MEMBER_ROLE_CHANGED: "MEMBER_ROLE_CHANGED",
  MEMBER_REMOVED: "MEMBER_REMOVED",
  INVITE_CODE_RESET: "INVITE_CODE_RESET",
} as const;

export type ActivityActionType =
  (typeof ActivityActionEnum)[keyof typeof ActivityActionEnum];

export type ActivityEntityType =
  | "TASK"
  | "PROJECT"
  | "WORKSPACE"
  | "MEMBER"
  | "SPRINT";

export interface ActivityLogDocument extends Document {
  workspace: mongoose.Types.ObjectId;
  actor: mongoose.Types.ObjectId;
  action: ActivityActionType;
  entityType: ActivityEntityType;
  entityId?: string | null;
  summary: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const activityLogSchema = new Schema<ActivityLogDocument>(
  {
    workspace: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
    },
    actor: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    action: {
      type: String,
      enum: Object.values(ActivityActionEnum),
      required: true,
    },
    entityType: {
      type: String,
      enum: ["TASK", "PROJECT", "WORKSPACE", "MEMBER", "SPRINT"],
      required: true,
    },
    entityId: {
      type: String,
      default: null,
    },
    summary: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

activityLogSchema.index({ workspace: 1, createdAt: -1 });

const ActivityLogModel = mongoose.model<ActivityLogDocument>(
  "ActivityLog",
  activityLogSchema
);

export default ActivityLogModel;
