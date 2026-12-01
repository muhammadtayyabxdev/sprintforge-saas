import { useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";
import { useQueryClient } from "@tanstack/react-query";
import useWorkspaceId from "./use-workspace-id";

const getSocketOrigin = () => {
  const apiUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";
  return apiUrl.replace(/\/api\/?$/, "");
};

export const useWorkspaceSocket = (enabled: boolean) => {
  const workspaceId = useWorkspaceId();
  const queryClient = useQueryClient();
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!enabled || !workspaceId) {
      setIsConnected(false);
      return;
    }

    const socket: Socket = io(getSocketOrigin(), {
      withCredentials: true,
      transports: ["websocket", "polling"],
      reconnectionAttempts: 5,
    });

    socket.on("connect", () => {
      setIsConnected(true);
      socket.emit("join-workspace", workspaceId);
    });

    socket.on("disconnect", () => {
      setIsConnected(false);
    });

    socket.on("task:changed", () => {
      queryClient.invalidateQueries({ queryKey: ["all-tasks", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["task-detail", workspaceId] });
      queryClient.invalidateQueries({
        queryKey: ["workspace-analytics", workspaceId],
      });
      queryClient.invalidateQueries({
        queryKey: ["workspace-reports", workspaceId],
      });
      queryClient.invalidateQueries({ queryKey: ["sprints", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["project-analytics"] });
    });

    socket.on("sprint:updated", () => {
      queryClient.invalidateQueries({ queryKey: ["sprints", workspaceId] });
      queryClient.invalidateQueries({
        queryKey: ["workspace-reports", workspaceId],
      });
    });

    socket.on("project:changed", () => {
      queryClient.invalidateQueries({ queryKey: ["allprojects", workspaceId] });
      queryClient.invalidateQueries({
        queryKey: ["workspace-analytics", workspaceId],
      });
    });

    socket.on("member:changed", () => {
      queryClient.invalidateQueries({ queryKey: ["members", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["workspace", workspaceId] });
    });

    socket.on("workspace:changed", () => {
      queryClient.invalidateQueries({ queryKey: ["workspace", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["userWorkspaces"] });
    });

    socket.on("activity:new", () => {
      queryClient.invalidateQueries({
        queryKey: ["workspace-activity", workspaceId],
      });
    });

    socket.on("task:comment", () => {
      queryClient.invalidateQueries({ queryKey: ["task-comments"] });
    });

    socket.on("notification:new", () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    });

    return () => {
      socket.emit("leave-workspace", workspaceId);
      socket.disconnect();
      setIsConnected(false);
    };
  }, [enabled, workspaceId, queryClient]);

  return { isConnected };
};
