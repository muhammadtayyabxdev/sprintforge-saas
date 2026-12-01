import http from "http";
import mongoose from "mongoose";
import app, { sessionMiddleware } from "./app";
import { config } from "./config/app.config";
import connectDatabase from "./config/database.config";
import { ensureDemoWorkspaceAndUser } from "./services/demo.service";
import { closeSocketServer, initSocketServer } from "./config/socket.config";

const httpServer = http.createServer(app);
initSocketServer(httpServer, sessionMiddleware);

const startServer = async () => {
  await connectDatabase();
  await ensureDemoWorkspaceAndUser();
  httpServer.listen(config.PORT, () => {
    console.log(
      `SprintForge API listening on port ${config.PORT} in ${config.NODE_ENV}`
    );
  });
};

const gracefulShutdown = async (signal: string) => {
  console.log(`${signal} received. Shutting down SprintForge API...`);
  await closeSocketServer();
  httpServer.close(async () => {
    await mongoose.disconnect();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
};

process.on("SIGTERM", () => void gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => void gracefulShutdown("SIGINT"));

startServer().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
