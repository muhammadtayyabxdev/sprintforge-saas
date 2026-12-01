import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAuthContext } from "@/context/auth-provider";
import { Loader } from "lucide-react";

const WorkspaceHeader = () => {
  const { workspaceLoading, workspace } = useAuthContext();
  return (
    <div className="w-full max-w-3xl mx-auto pb-2">
      {workspaceLoading ? (
        <Loader className="w-6 h-6 animate-spin text-muted-foreground" />
      ) : (
        <div className="flex items-center gap-4">
          <Avatar className="size-14 rounded-lg font-bold">
            <AvatarFallback className="rounded-lg bg-foreground text-background font-mono text-2xl">
              {workspace?.name?.split(" ")?.[0]?.charAt(0).toUpperCase() || "W"}
            </AvatarFallback>
          </Avatar>
          <div className="grid flex-1 text-left leading-tight gap-0.5">
            <span className="truncate font-semibold text-xl tracking-tight">
              {workspace?.name}
            </span>
            <span className="truncate text-xs text-muted-foreground">
              Organization Workspace
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkspaceHeader;
