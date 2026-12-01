import { Router } from "express";
import {
  assignTaskToSprintController,
  createSprintController,
  deleteSprintController,
  getWorkspaceSprintsController,
  updateSprintController,
  updateSprintStatusController,
} from "../controllers/sprint.controller";

const sprintRoutes = Router();

sprintRoutes.post("/workspace/:workspaceId/create", createSprintController);
sprintRoutes.get("/workspace/:workspaceId/all", getWorkspaceSprintsController);
sprintRoutes.put(
  "/:sprintId/workspace/:workspaceId/update",
  updateSprintController
);
sprintRoutes.patch(
  "/:sprintId/workspace/:workspaceId/status",
  updateSprintStatusController
);
sprintRoutes.patch(
  "/:sprintId/workspace/:workspaceId/assign-task",
  assignTaskToSprintController
);
sprintRoutes.delete(
  "/:sprintId/workspace/:workspaceId/delete",
  deleteSprintController
);

export default sprintRoutes;
