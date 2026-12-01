import mongoose, { Document, Schema } from "mongoose";

export interface TaskCommentDocument extends Document {
  task: mongoose.Types.ObjectId;
  workspace: mongoose.Types.ObjectId;
  author: mongoose.Types.ObjectId;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

const taskCommentSchema = new Schema<TaskCommentDocument>(
  {
    task: {
      type: Schema.Types.ObjectId,
      ref: "Task",
      required: true,
    },
    workspace: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
    },
    author: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
  },
  {
    timestamps: true,
  }
);

taskCommentSchema.index({ task: 1, createdAt: 1 });
taskCommentSchema.index({ workspace: 1, createdAt: -1 });

const TaskCommentModel = mongoose.model<TaskCommentDocument>(
  "TaskComment",
  taskCommentSchema
);

export default TaskCommentModel;
