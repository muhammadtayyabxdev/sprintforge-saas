import { Request, Response } from "express";

import { asyncHandler } from "../middlewares/asyncHandler.middleware";
import {
  changeRoleSchema,
  createWorkspaceSchema,
  memberIdSchema,
  updateWorkspaceSchema,
  workspaceIdSchema,
} from "../validation/workspace.validation";
import { HTTPSTATUS } from "../config/http.config";
import {
  changeMemberRoleService,
  createWorkspaceService,
  deleteWorkspaceService,
  getAllWorkspacesUserIsMemberService,
  getWorkspaceAnalyticsService,
  getWorkspaceByIdService,
  getWorkspaceMembersService,
  getWorkspaceReportsService,
  removeMemberFromWorkspaceService,
  resetWorkspaceInviteCodeService,
  updateWorkspaceByIdService,
} from "../services/workspace.service";
import { getMemberRoleInWorkspace } from "../services/member.service";
import { Permissions } from "../enums/role.enum";
import { roleGuard } from "../utils/roleGuard";
import {
  getWorkspaceActivityService,
  logActivity,
} from "../services/activity.service";
import { ActivityActionEnum } from "../models/activity-log.model";
import { emitWorkspaceEvent } from "../config/socket.config";
import { createNotification } from "../services/notification.service";
import { NotificationTypeEnum } from "../models/notification.model";

export const createWorkspaceController = asyncHandler(
  async (req: Request, res: Response) => {
    const body = createWorkspaceSchema.parse(req.body);

    const userId = req.user?._id;
    const { workspace } = await createWorkspaceService(userId, body);

    await createNotification({
      recipientId: userId,
      actorId: userId,
      workspaceId: workspace._id.toString(),
      type: NotificationTypeEnum.MEMBER_JOINED,
      title: "Workspace ready",
      message: `Created "${workspace.name}". Create projects, plan a sprint, or invite teammates.`,
      entityId: workspace._id.toString(),
      allowSelf: true,
    });

    return res.status(HTTPSTATUS.CREATED).json({
      message: "Workspace created successfully",
      workspace,
    });
  }
);

export const getAllWorkspacesUserIsMemberController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;

    const { workspaces } = await getAllWorkspacesUserIsMemberService(userId);

    return res.status(HTTPSTATUS.OK).json({
      message: "User workspaces fetched successfully",
      workspaces,
    });
  }
);

export const getWorkspaceByIdController = asyncHandler(
  async (req: Request, res: Response) => {
    const workspaceId = workspaceIdSchema.parse(req.params.id);
    const userId = req.user?._id;

    await getMemberRoleInWorkspace(userId, workspaceId);

    const { workspace } = await getWorkspaceByIdService(workspaceId);

    return res.status(HTTPSTATUS.OK).json({
      message: "Workspace fetched successfully",
      workspace,
    });
  }
);

export const getWorkspaceMembersController = asyncHandler(
  async (req: Request, res: Response) => {
    const workspaceId = workspaceIdSchema.parse(req.params.id);
    const userId = req.user?._id;

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.VIEW_ONLY]);

    const { members, roles } = await getWorkspaceMembersService(workspaceId);

    return res.status(HTTPSTATUS.OK).json({
      message: "Workspace members retrieved successfully",
      members,
      roles,
    });
  }
);

export const getWorkspaceAnalyticsController = asyncHandler(
  async (req: Request, res: Response) => {
    const workspaceId = workspaceIdSchema.parse(req.params.id);
    const userId = req.user?._id;

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.VIEW_ONLY]);

    const { analytics } = await getWorkspaceAnalyticsService(workspaceId);

    return res.status(HTTPSTATUS.OK).json({
      message: "Workspace analytics retrieved successfully",
      analytics,
    });
  }
);

export const getWorkspaceReportsController = asyncHandler(
  async (req: Request, res: Response) => {
    const workspaceId = workspaceIdSchema.parse(req.params.id);
    const userId = req.user?._id;

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.VIEW_ONLY]);

    const { reports } = await getWorkspaceReportsService(workspaceId);

    return res.status(HTTPSTATUS.OK).json({
      message: "Workspace reports retrieved successfully",
      reports,
    });
  }
);

export const getWorkspaceActivityController = asyncHandler(
  async (req: Request, res: Response) => {
    const workspaceId = workspaceIdSchema.parse(req.params.id);
    const userId = req.user?._id;

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.VIEW_ONLY]);

    const limit = parseInt(req.query.limit as string, 10) || 30;
    const { activities } = await getWorkspaceActivityService(
      workspaceId,
      limit
    );

    return res.status(HTTPSTATUS.OK).json({
      message: "Workspace activity retrieved successfully",
      activities,
    });
  }
);

export const changeWorkspaceMemberRoleController = asyncHandler(
  async (req: Request, res: Response) => {
    const workspaceId = workspaceIdSchema.parse(req.params.id);
    const { memberId, roleId } = changeRoleSchema.parse(req.body);

    const userId = req.user?._id;

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.CHANGE_MEMBER_ROLE]);

    const { member, roleName } = await changeMemberRoleService(
      workspaceId,
      memberId,
      roleId
    );

    await logActivity({
      workspaceId,
      actorId: userId,
      action: ActivityActionEnum.MEMBER_ROLE_CHANGED,
      entityType: "MEMBER",
      entityId: memberId,
      summary: `Updated member role to ${roleName}`,
    });
    emitWorkspaceEvent(workspaceId, "member:changed", {
      type: "role_changed",
      memberId,
    });

    return res.status(HTTPSTATUS.OK).json({
      message: "Member Role changed successfully",
      member,
    });
  }
);

export const removeMemberFromWorkspaceController = asyncHandler(
  async (req: Request, res: Response) => {
    const workspaceId = workspaceIdSchema.parse(req.params.id);
    const memberId = memberIdSchema.parse(req.params.memberId);
    const userId = req.user?._id;

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.REMOVE_MEMBER]);

    await removeMemberFromWorkspaceService(workspaceId, memberId);

    await logActivity({
      workspaceId,
      actorId: userId,
      action: ActivityActionEnum.MEMBER_REMOVED,
      entityType: "MEMBER",
      entityId: memberId,
      summary: "Removed a member from the workspace",
    });
    emitWorkspaceEvent(workspaceId, "member:changed", {
      type: "removed",
      memberId,
    });

    return res.status(HTTPSTATUS.OK).json({
      message: "Member removed from workspace successfully",
    });
  }
);

export const resetWorkspaceInviteCodeController = asyncHandler(
  async (req: Request, res: Response) => {
    const workspaceId = workspaceIdSchema.parse(req.params.id);
    const userId = req.user?._id;

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.MANAGE_WORKSPACE_SETTINGS]);

    const { inviteCode } = await resetWorkspaceInviteCodeService(workspaceId);

    await logActivity({
      workspaceId,
      actorId: userId,
      action: ActivityActionEnum.INVITE_CODE_RESET,
      entityType: "WORKSPACE",
      entityId: workspaceId,
      summary: "Regenerated workspace invite link",
    });
    emitWorkspaceEvent(workspaceId, "workspace:changed", {
      type: "invite_reset",
    });

    return res.status(HTTPSTATUS.OK).json({
      message: "Workspace invite code regenerated successfully",
      inviteCode,
    });
  }
);

export const updateWorkspaceByIdController = asyncHandler(
  async (req: Request, res: Response) => {
    const workspaceId = workspaceIdSchema.parse(req.params.id);
    const { name, description } = updateWorkspaceSchema.parse(req.body);

    const userId = req.user?._id;

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.EDIT_WORKSPACE]);

    const { workspace } = await updateWorkspaceByIdService(
      workspaceId,
      name,
      description
    );

    await logActivity({
      workspaceId,
      actorId: userId,
      action: ActivityActionEnum.WORKSPACE_UPDATED,
      entityType: "WORKSPACE",
      entityId: workspaceId,
      summary: `Updated workspace details (${workspace.name})`,
    });
    emitWorkspaceEvent(workspaceId, "workspace:changed", {
      type: "updated",
    });

    return res.status(HTTPSTATUS.OK).json({
      message: "Workspace updated successfully",
      workspace,
    });
  }
);

export const deleteWorkspaceByIdController = asyncHandler(
  async (req: Request, res: Response) => {
    const workspaceId = workspaceIdSchema.parse(req.params.id);

    const userId = req.user?._id;

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.DELETE_WORKSPACE]);

    const { currentWorkspace } = await deleteWorkspaceService(
      workspaceId,
      userId
    );

    return res.status(HTTPSTATUS.OK).json({
      message: "Workspace deleted successfully",
      currentWorkspace,
    });
  }
);
