import { useState } from "react";
import { Navigate, Outlet, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, Loader, LogOut } from "lucide-react";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AuthProvider, useAuthContext } from "@/context/auth-provider";
import Asidebar from "@/components/asidebar/asidebar";
import Header from "@/components/header";
import CreateWorkspaceDialog from "@/components/workspace/create-workspace-dialog";
import CreateProjectDialog from "@/components/workspace/project/create-project-dialog";
import TaskDetailDrawer from "@/components/workspace/task/task-detail-drawer";
import CommandPalette from "@/components/command-palette";
import { useWorkspaceSocket } from "@/hooks/use-workspace-socket";
import useWorkspaceId from "@/hooks/use-workspace-id";
import {
  createWorkspaceMutationFn,
  getAllWorkspacesUserIsMemberQueryFn,
} from "@/lib/api";
import Logo from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import LogoutDialog from "@/components/asidebar/logout-dialog";
import { toast } from "@/hooks/use-toast";

const WorkspaceOnboarding = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [logoutOpen, setLogoutOpen] = useState(false);

  const { mutate, isPending } = useMutation({
    mutationFn: createWorkspaceMutationFn,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["authUser"] });
      queryClient.invalidateQueries({ queryKey: ["userWorkspaces"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      toast({
        title: "Workspace created",
        description: `"${data.workspace.name}" is ready.`,
        variant: "success",
      });
      navigate(`/workspace/${data.workspace._id}`, { replace: true });
    },
    onError: (err) => {
      toast({
        title: "Could not create workspace",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || isPending) return;
    mutate({ name: name.trim(), description: description.trim() });
  };

  return (
    <div className="min-h-svh bg-background flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md rounded-xl border bg-card p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold tracking-tight">
            <Logo />
            <span>SprintForge</span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setLogoutOpen(true)}
            className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-destructive"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </Button>
        </div>

        <div className="space-y-1.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border bg-muted/40">
            <Building2 className="h-4 w-4 text-foreground" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight pt-1">
            Create your workspace
          </h1>
          <p className="text-xs text-muted-foreground leading-relaxed">
            You don&apos;t have an active workspace selected yet. Create a
            workspace to start organizing projects, sprints, and tasks.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium" htmlFor="onboarding-ws-name">
              Workspace Name
            </label>
            <Input
              id="onboarding-ws-name"
              placeholder="Acme Engineering"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="h-10"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium" htmlFor="onboarding-ws-desc">
              Description (Optional)
            </label>
            <Textarea
              id="onboarding-ws-desc"
              rows={2}
              placeholder="Core product delivery, sprint ops, and platform team..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="text-xs resize-none"
            />
          </div>

          <Button
            type="submit"
            disabled={isPending || !name.trim()}
            className="w-full h-10"
          >
            {isPending && <Loader className="h-4 w-4 animate-spin" />}
            Create Workspace
          </Button>
        </form>
      </div>

      <LogoutDialog isOpen={logoutOpen} setIsOpen={setLogoutOpen} />
    </div>
  );
};

const AppShell = () => {
  const { user } = useAuthContext();
  const workspaceId = useWorkspaceId();
  const { isConnected } = useWorkspaceSocket(
    Boolean(user?._id && workspaceId)
  );
  const [paletteOpen, setPaletteOpen] = useState(false);

  const { data: workspacesData, isLoading: workspacesLoading } = useQuery({
    queryKey: ["userWorkspaces"],
    queryFn: getAllWorkspacesUserIsMemberQueryFn,
    enabled: Boolean(user?._id),
    staleTime: 0,
  });

  const workspaces = workspacesData?.workspaces || [];

  if (!workspaceId) {
    if (workspacesLoading) {
      return (
        <div className="flex min-h-svh items-center justify-center bg-background">
          <Loader className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      );
    }
    if (workspaces.length > 0) {
      return <Navigate to={`/workspace/${workspaces[0]._id}`} replace />;
    }
    return <WorkspaceOnboarding />;
  }

  if (
    !workspacesLoading &&
    workspaces.length > 0 &&
    !workspaces.some((w) => w._id === workspaceId)
  ) {
    return <Navigate to={`/workspace/${workspaces[0]._id}`} replace />;
  }

  if (!workspacesLoading && workspaces.length === 0) {
    return <WorkspaceOnboarding />;
  }

  return (
    <SidebarProvider>
      <Asidebar />
      <SidebarInset className="overflow-x-hidden">
        <div className="w-full">
          <Header
            isLiveConnected={isConnected}
            onOpenPalette={() => setPaletteOpen(true)}
          />
          <div className="px-3 sm:px-5 lg:px-8 py-4">
            <Outlet />
          </div>
          <CreateWorkspaceDialog />
          <CreateProjectDialog />
          <TaskDetailDrawer />
          <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
};

const AppLayout = () => {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
};

export default AppLayout;
