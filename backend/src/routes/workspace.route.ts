import { Router } from "express";
import {
  changeWorkspaceMemberRoleController,
  createWorkspaceController,
  deleteWorkspaceByIdController,
  getAllWorkspacesUserIsMemberController,
  getWorkspaceActivityController,
  getWorkspaceAnalyticsController,
  getWorkspaceByIdController,
  getWorkspaceMembersController,
  getWorkspaceReportsController,
  removeMemberFromWorkspaceController,
  resetWorkspaceInviteCodeController,
  updateWorkspaceByIdController,
} from "../controllers/workspace.controller";

const workspaceRoutes = Router();

workspaceRoutes.post("/create/new", createWorkspaceController);
workspaceRoutes.put("/update/:id", updateWorkspaceByIdController);

workspaceRoutes.put(
  "/change/member/role/:id",
  changeWorkspaceMemberRoleController
);

workspaceRoutes.post("/reset-invite/:id", resetWorkspaceInviteCodeController);
workspaceRoutes.delete(
  "/member/:id/:memberId",
  removeMemberFromWorkspaceController
);

workspaceRoutes.delete("/delete/:id", deleteWorkspaceByIdController);

workspaceRoutes.get("/all", getAllWorkspacesUserIsMemberController);
workspaceRoutes.get("/members/:id", getWorkspaceMembersController);
workspaceRoutes.get("/analytics/:id", getWorkspaceAnalyticsController);
workspaceRoutes.get("/reports/:id", getWorkspaceReportsController);
workspaceRoutes.get("/activity/:id", getWorkspaceActivityController);

workspaceRoutes.get("/:id", getWorkspaceByIdController);

export default workspaceRoutes;
