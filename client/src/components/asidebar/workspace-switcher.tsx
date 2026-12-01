import * as React from "react";
import { Check, ChevronsUpDown, Loader, Plus } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useNavigate } from "react-router-dom";
import useWorkspaceId from "@/hooks/use-workspace-id";
import useCreateWorkspaceDialog from "@/hooks/use-create-workspace-dialog";
import { useAuthContext } from "@/context/auth-provider";
import { useQuery } from "@tanstack/react-query";
import { getAllWorkspacesUserIsMemberQueryFn } from "@/lib/api";

type WorkspaceSummary = {
  _id: string;
  name: string;
};

const formatRoleLabel = (roleName?: string) => {
  if (!roleName) return "Workspace";
  return roleName.charAt(0).toUpperCase() + roleName.slice(1).toLowerCase();
};

export function WorkspaceSwitcher() {
  const navigate = useNavigate();
  const { isMobile } = useSidebar();
  const { user, workspace: currentWorkspaceDetails } = useAuthContext();

  const { onOpen } = useCreateWorkspaceDialog();
  const workspaceId = useWorkspaceId();

  const [activeWorkspace, setActiveWorkspace] =
    React.useState<WorkspaceSummary>();

  const { data, isPending } = useQuery({
    queryKey: ["userWorkspaces"],
    queryFn: getAllWorkspacesUserIsMemberQueryFn,
    staleTime: 1,
    refetchOnMount: true,
  });

  const workspaces = data?.workspaces;

  React.useEffect(() => {
    if (workspaces?.length) {
      const workspace = workspaceId
        ? workspaces.find((ws) => ws._id === workspaceId)
        : workspaces[0];

      if (workspace) {
        setActiveWorkspace(workspace);
      } else {
        setActiveWorkspace(workspaces[0]);
        navigate(`/workspace/${workspaces[0]._id}`, { replace: true });
      }
    }
  }, [workspaceId, workspaces, navigate]);

  const currentMember = currentWorkspaceDetails?.members?.find(
    (member) => member.userId === user?._id
  );
  const roleLabel = formatRoleLabel(currentMember?.role?.name);

  const onSelect = (workspace: WorkspaceSummary) => {
    setActiveWorkspace(workspace);
    navigate(`/workspace/${workspace._id}`);
  };

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              tooltip={activeWorkspace?.name || "Switch workspace"}
              className="hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              {activeWorkspace ? (
                <>
                  <div className="flex aspect-square size-8 shrink-0 items-center justify-center rounded-md bg-sidebar-primary font-mono text-xs font-semibold text-sidebar-primary-foreground">
                    {activeWorkspace.name
                      .split(" ")?.[0]
                      ?.charAt(0)
                      .toUpperCase()}
                  </div>
                  <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
                    <span className="truncate font-semibold text-[13.5px]">
                      {activeWorkspace.name}
                    </span>
                    <span className="truncate text-[11px] font-mono text-muted-foreground">
                      {roleLabel}
                    </span>
                  </div>
                </>
              ) : (
                <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
                  <span className="truncate font-medium text-muted-foreground">
                    Select workspace
                  </span>
                </div>
              )}
              <ChevronsUpDown className="ml-auto size-4 shrink-0 text-muted-foreground group-data-[collapsible=icon]:hidden" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
            align="start"
            side={isMobile ? "bottom" : "right"}
            sideOffset={6}
          >
            <DropdownMenuLabel className="text-[11px] uppercase tracking-wider font-medium text-muted-foreground">
              Workspaces
            </DropdownMenuLabel>
            {isPending ? <Loader className="w-4 h-4 animate-spin m-2" /> : null}

            {workspaces?.map((workspace) => (
              <DropdownMenuItem
                key={workspace._id}
                onClick={() => onSelect(workspace)}
                className="gap-2 p-2 !cursor-pointer"
              >
                <div className="flex size-6 shrink-0 items-center justify-center rounded border font-mono text-xs">
                  {workspace.name.split(" ")?.[0]?.charAt(0).toUpperCase()}
                </div>
                <span className="truncate">{workspace.name}</span>

                {workspace._id === workspaceId && (
                  <DropdownMenuShortcut className="tracking-normal !opacity-100">
                    <Check className="w-4 h-4" />
                  </DropdownMenuShortcut>
                )}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="gap-2 p-2 !cursor-pointer"
              onClick={onOpen}
            >
              <div className="flex size-6 items-center justify-center rounded border bg-background">
                <Plus className="size-3.5" />
              </div>
              <span className="text-sm font-medium text-muted-foreground">
                Create workspace
              </span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
