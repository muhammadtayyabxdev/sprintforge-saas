import { Router } from "express";
import multer from "multer";
import {
  addSubtaskController,
  addTaskAttachmentController,
  createTaskCommentController,
  createTaskController,
  deleteSubtaskController,
  deleteTaskAttachmentController,
  deleteTaskCommentController,
  deleteTaskController,
  downloadTaskAttachmentController,
  getAllTasksController,
  getTaskByIdController,
  getTaskCommentsController,
  toggleSubtaskController,
  updateTaskController,
  updateTaskStatusController,
} from "../controllers/task.controller";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
    files: 1,
  },
});

const taskRoutes = Router();

taskRoutes.post(
  "/project/:projectId/workspace/:workspaceId/create",
  createTaskController
);

taskRoutes.delete("/:id/workspace/:workspaceId/delete", deleteTaskController);

taskRoutes.post("/:id/workspace/:workspaceId/subtasks", addSubtaskController);
taskRoutes.patch(
  "/:id/workspace/:workspaceId/subtasks/:subtaskId",
  toggleSubtaskController
);
taskRoutes.delete(
  "/:id/workspace/:workspaceId/subtasks/:subtaskId",
  deleteSubtaskController
);

taskRoutes.post(
  "/:id/workspace/:workspaceId/attachments",
  upload.single("file"),
  addTaskAttachmentController
);
taskRoutes.get(
  "/:id/workspace/:workspaceId/attachments/:attachmentId/download",
  downloadTaskAttachmentController
);
taskRoutes.delete(
  "/:id/workspace/:workspaceId/attachments/:attachmentId",
  deleteTaskAttachmentController
);

taskRoutes.get("/:id/workspace/:workspaceId/comments", getTaskCommentsController);
taskRoutes.post(
  "/:id/workspace/:workspaceId/comments",
  createTaskCommentController
);
taskRoutes.delete(
  "/:id/workspace/:workspaceId/comments/:commentId",
  deleteTaskCommentController
);

taskRoutes.put(
  "/:id/project/:projectId/workspace/:workspaceId/update",
  updateTaskController
);

taskRoutes.patch(
  "/:id/project/:projectId/workspace/:workspaceId/status",
  updateTaskStatusController
);

taskRoutes.get("/workspace/:workspaceId/all", getAllTasksController);

taskRoutes.get(
  "/:id/project/:projectId/workspace/:workspaceId",
  getTaskByIdController
);

export default taskRoutes;
