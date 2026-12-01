import { Router } from "express";
import {
  getUserNotificationsController,
  markAllNotificationsReadController,
  markNotificationReadController,
} from "../controllers/notification.controller";

const notificationRoutes = Router();

notificationRoutes.get("/", getUserNotificationsController);
notificationRoutes.patch("/read-all", markAllNotificationsReadController);
notificationRoutes.patch("/:id/read", markNotificationReadController);

export default notificationRoutes;
