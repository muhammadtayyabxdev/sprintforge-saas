import mongoose, { Document, Schema } from "mongoose";

export const SprintStatusEnum = {
  PLANNING: "PLANNING",
  ACTIVE: "ACTIVE",
  COMPLETED: "COMPLETED",
} as const;

export type SprintStatusEnumType =
  (typeof SprintStatusEnum)[keyof typeof SprintStatusEnum];

export interface SprintDocument extends Document {
  name: string;
  goal: string;
  workspace: mongoose.Types.ObjectId;
  project: mongoose.Types.ObjectId | null;
  status: SprintStatusEnumType;
  startDate: Date;
  endDate: Date;
  completedAt: Date | null;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const sprintSchema = new Schema<SprintDocument>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    goal: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    workspace: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
    },
    project: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      default: null,
    },
    status: {
      type: String,
      enum: Object.values(SprintStatusEnum),
      default: SprintStatusEnum.PLANNING,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

sprintSchema.index({ workspace: 1, status: 1 });
sprintSchema.index({ workspace: 1, createdAt: -1 });

const SprintModel = mongoose.model<SprintDocument>("Sprint", sprintSchema);

export default SprintModel;
