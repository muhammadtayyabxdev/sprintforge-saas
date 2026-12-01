import { Request, Response } from "express";
import { z } from "zod";
import { asyncHandler } from "../middlewares/asyncHandler.middleware";
import { HTTPSTATUS } from "../config/http.config";
import {
  getUserNotificationsService,
  markAllNotificationsReadService,
  markNotificationReadService,
} from "../services/notification.service";

const notificationIdSchema = z
  .string()
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid notification ID format");

export const getUserNotificationsController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    const limit = parseInt(req.query.limit as string, 10) || 25;

    const { notifications, unreadCount } = await getUserNotificationsService(
      userId,
      limit
    );

    return res.status(HTTPSTATUS.OK).json({
      message: "Notifications fetched successfully",
      notifications,
      unreadCount,
    });
  }
);

export const markNotificationReadController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    const notificationId = notificationIdSchema.parse(req.params.id);

    const { notification } = await markNotificationReadService(
      userId,
      notificationId
    );

    return res.status(HTTPSTATUS.OK).json({
      message: "Notification marked as read",
      notification,
    });
  }
);

export const markAllNotificationsReadController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    await markAllNotificationsReadService(userId);

    return res.status(HTTPSTATUS.OK).json({
      message: "All notifications marked as read",
    });
  }
);
