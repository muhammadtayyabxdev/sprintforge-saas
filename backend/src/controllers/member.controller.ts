import { Request, Response } from "express";
import { asyncHandler } from "../middlewares/asyncHandler.middleware";
import { z } from "zod";
import { HTTPSTATUS } from "../config/http.config";
import { joinWorkspaceByInviteService } from "../services/member.service";
import { logActivity } from "../services/activity.service";
import { ActivityActionEnum } from "../models/activity-log.model";
import { emitWorkspaceEvent } from "../config/socket.config";

export const joinWorkspaceController = asyncHandler(
  async (req: Request, res: Response) => {
    const inviteCode = z.string().trim().min(1).parse(req.params.inviteCode);
    const userId = req.user?._id;

    const { workspaceId, role } = await joinWorkspaceByInviteService(
      userId,
      inviteCode
    );

    await logActivity({
      workspaceId: workspaceId.toString(),
      actorId: userId,
      action: ActivityActionEnum.MEMBER_JOINED,
      entityType: "MEMBER",
      entityId: userId,
      summary: "Joined the workspace via invite link",
    });
    emitWorkspaceEvent(workspaceId.toString(), "member:changed", {
      type: "joined",
      userId,
    });

    return res.status(HTTPSTATUS.OK).json({
      message: "Successfully joined the workspace",
      workspaceId,
      role,
    });
  }
);
