import NotificationModel, { NotificationType } from "../models/notification.model";
import { emitUserEvent } from "../config/socket.config";
import { NotFoundException } from "../utils/appError";

export const createNotification = async ({
  recipientId,
  actorId,
  workspaceId,
  type,
  title,
  message,
  entityId,
  allowSelf = false,
}: {
  recipientId: string;
  actorId: string;
  workspaceId: string;
  type: NotificationType;
  title: string;
  message: string;
  entityId?: string | null;
  allowSelf?: boolean;
}) => {
  if (!recipientId || (!allowSelf && recipientId.toString() === actorId.toString())) {
    return;
  }

  try {
    const notification = await NotificationModel.create({
      recipient: recipientId,
      actor: actorId,
      workspace: workspaceId,
      type,
      title: title.slice(0, 150),
      message: message.slice(0, 300),
      entityId: entityId || null,
    });

    emitUserEvent(recipientId.toString(), "notification:new", {
      notificationId: notification._id.toString(),
      type,
      title,
    });
  } catch (error) {
    console.error("Failed to create notification:", error);
  }
};

export const getUserNotificationsService = async (
  userId: string,
  limit: number = 25
) => {
  const safeLimit = Math.min(Math.max(limit, 1), 100);

  const [notifications, unreadCount] = await Promise.all([
    NotificationModel.find({ recipient: userId })
      .sort({ createdAt: -1 })
      .limit(safeLimit)
      .populate("actor", "_id name profilePicture -password")
      .lean(),
    NotificationModel.countDocuments({ recipient: userId, isRead: false }),
  ]);

  return { notifications, unreadCount };
};

export const markNotificationReadService = async (
  userId: string,
  notificationId: string
) => {
  const notification = await NotificationModel.findOneAndUpdate(
    { _id: notificationId, recipient: userId },
    { isRead: true },
    { new: true }
  );

  if (!notification) {
    throw new NotFoundException("Notification not found");
  }

  return { notification };
};

export const markAllNotificationsReadService = async (userId: string) => {
  await NotificationModel.updateMany(
    { recipient: userId, isRead: false },
    { isRead: true }
  );
};
