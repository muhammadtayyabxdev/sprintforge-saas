import { Server as HttpServer, ServerResponse } from "http";
import { RequestHandler } from "express";
import passport from "passport";
import { Server, Socket } from "socket.io";
import { config } from "./app.config";
import MemberModel from "../models/member.model";

let io: Server | null = null;

const wrapExpressMiddleware =
  (middleware: RequestHandler) =>
  (socket: Socket, next: (err?: Error) => void) => {
    const res = new ServerResponse(socket.request);
    middleware(socket.request as any, res as any, next as any);
  };

export const initSocketServer = (
  httpServer: HttpServer,
  sessionMiddleware: RequestHandler
) => {
  io = new Server(httpServer, {
    cors: {
      origin: config.FRONTEND_ORIGIN,
      credentials: true,
      methods: ["GET", "POST"],
    },
    pingTimeout: 20000,
    pingInterval: 25000,
  });

  io.use(wrapExpressMiddleware(sessionMiddleware));
  io.use(wrapExpressMiddleware(passport.initialize() as RequestHandler));
  io.use(wrapExpressMiddleware(passport.session() as RequestHandler));

  io.use((socket, next) => {
    const req = socket.request as any;
    if (!req.user?._id) {
      return next(new Error("Unauthorized"));
    }
    socket.data.userId = req.user._id.toString();
    next();
  });

  io.on("connection", (socket) => {
    if (socket.data.userId) {
      void socket.join(`user:${socket.data.userId}`);
    }

    socket.on("join-workspace", async (workspaceId: string) => {
      if (
        typeof workspaceId !== "string" ||
        !/^[0-9a-fA-F]{24}$/.test(workspaceId)
      ) {
        return;
      }
      try {
        const isMember = await MemberModel.exists({
          userId: socket.data.userId,
          workspaceId,
        });
        if (isMember) {
          await socket.join(`workspace:${workspaceId}`);
        }
      } catch {
        // Ignore membership lookup error during transient socket disconnect
      }
    });

    socket.on("leave-workspace", (workspaceId: string) => {
      if (typeof workspaceId === "string") {
        socket.leave(`workspace:${workspaceId}`);
      }
    });
  });

  return io;
};

export const emitWorkspaceEvent = (
  workspaceId: string,
  event: string,
  payload: Record<string, unknown> = {}
) => {
  if (!io || !workspaceId) return;
  io.to(`workspace:${workspaceId.toString()}`).emit(event, payload);
};

export const emitUserEvent = (
  userId: string,
  event: string,
  payload: Record<string, unknown> = {}
) => {
  if (!io || !userId) return;
  io.to(`user:${userId.toString()}`).emit(event, payload);
};

export const closeSocketServer = async () => {
  if (!io) return;
  await io.close();
  io = null;
};
