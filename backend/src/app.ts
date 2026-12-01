import "dotenv/config";
import express, { Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import session from "cookie-session";
import passport from "passport";
import { config } from "./config/app.config";
import { errorHandler } from "./middlewares/errorHandler.middleware";
import { HTTPSTATUS } from "./config/http.config";
import { NotFoundException } from "./utils/appError";

import "./config/passport.config";
import authRoutes from "./routes/auth.route";
import userRoutes from "./routes/user.route";
import isAuthenticated from "./middlewares/isAuthenticated.middleware";
import workspaceRoutes from "./routes/workspace.route";
import memberRoutes from "./routes/member.route";
import notificationRoutes from "./routes/notification.route";
import projectRoutes from "./routes/project.route";
import taskRoutes from "./routes/task.route";
import sprintRoutes from "./routes/sprint.route";

const app = express();
const BASE_PATH = config.BASE_PATH;

app.set("trust proxy", 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

app.use(
  cors({
    origin: config.FRONTEND_ORIGIN,
    credentials: true,
  })
);

app.use(express.json({ limit: "50kb" }));
app.use(express.urlencoded({ extended: true, limit: "50kb" }));

const isProduction = config.NODE_ENV === "production";

export const sessionMiddleware = session({
  name: "session",
  keys: [config.SESSION_SECRET],
  maxAge: 24 * 60 * 60 * 1000,
  secure: isProduction,
  httpOnly: true,
  sameSite: isProduction ? "none" : "lax",
});

app.use(sessionMiddleware);
app.use(passport.initialize());
app.use(passport.session());

const isTestEnv = config.NODE_ENV === "test";

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: () => isTestEnv,
  message: { message: "Too many requests, please try again later." },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: () => isTestEnv,
  message: {
    message: "Too many authentication attempts, please try again later.",
  },
});

app.use(`${BASE_PATH}/`, apiLimiter);
app.use(`${BASE_PATH}/auth/login`, authLimiter);
app.use(`${BASE_PATH}/auth/register`, authLimiter);
app.use(`${BASE_PATH}/auth/forgot-password`, authLimiter);
app.use(`${BASE_PATH}/auth/reset-password`, authLimiter);

app.get("/", (_req: Request, res: Response) => {
  res.status(HTTPSTATUS.OK).json({
    service: "SprintForge API",
    status: "ok",
    environment: config.NODE_ENV,
  });
});

app.get("/health", (_req: Request, res: Response) => {
  res.status(HTTPSTATUS.OK).json({
    status: "UP",
    service: "SprintForge API",
    timestamp: new Date().toISOString(),
  });
});

app.use(`${BASE_PATH}/auth`, authRoutes);
app.use(`${BASE_PATH}/user`, isAuthenticated, userRoutes);
app.use(`${BASE_PATH}/workspace`, isAuthenticated, workspaceRoutes);
app.use(`${BASE_PATH}/member`, isAuthenticated, memberRoutes);
app.use(`${BASE_PATH}/notification`, isAuthenticated, notificationRoutes);
app.use(`${BASE_PATH}/project`, isAuthenticated, projectRoutes);
app.use(`${BASE_PATH}/task`, isAuthenticated, taskRoutes);
app.use(`${BASE_PATH}/sprint`, isAuthenticated, sprintRoutes);

app.use((req: Request, _res: Response, next) => {
  next(new NotFoundException(`Route ${req.originalUrl} not found`));
});

app.use(errorHandler);

export default app;
