import ActivityLogModel, {
  ActivityActionType,
  ActivityEntityType,
} from "../models/activity-log.model";
import { emitWorkspaceEvent } from "../config/socket.config";

export const logActivity = async ({
  workspaceId,
  actorId,
  action,
  entityType,
  entityId,
  summary,
  metadata = {},
}: {
  workspaceId: string;
  actorId: string;
  action: ActivityActionType;
  entityType: ActivityEntityType;
  entityId?: string | null;
  summary: string;
  metadata?: Record<string, unknown>;
}) => {
  try {
    const log = await ActivityLogModel.create({
      workspace: workspaceId,
      actor: actorId,
      action,
      entityType,
      entityId: entityId || null,
      summary: summary.slice(0, 300),
      metadata,
    });

    emitWorkspaceEvent(workspaceId, "activity:new", {
      activityId: log._id.toString(),
      action,
      entityType,
    });
  } catch (error) {
    console.error("Failed to record workspace activity:", error);
  }
};

export const getWorkspaceActivityService = async (
  workspaceId: string,
  limit: number = 30
) => {
  const safeLimit = Math.min(Math.max(limit, 1), 100);

  const activities = await ActivityLogModel.find({ workspace: workspaceId })
    .sort({ createdAt: -1 })
    .limit(safeLimit)
    .populate("actor", "_id name email profilePicture -password")
    .lean();

  return { activities };
};
