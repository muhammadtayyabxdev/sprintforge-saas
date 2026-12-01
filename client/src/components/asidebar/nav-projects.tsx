import {
  ArrowRight,
  Folder,
  Loader,
  MoreHorizontal,
  Plus,
  Trash2,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import useWorkspaceId from "@/hooks/use-workspace-id";
import useCreateProjectDialog from "@/hooks/use-create-project-dialog";
import { ConfirmDialog } from "../resuable/confirm-dialog";
import useConfirmDialog from "@/hooks/use-confirm-dialog";
import { Button } from "../ui/button";
import { Permissions } from "@/constant";
import PermissionsGuard from "../resuable/permission-guard";
import { ProjectIcon } from "../workspace/project/project-icon";
import { useState } from "react";
import useGetProjectsInWorkspaceQuery from "@/hooks/api/use-get-projects";
import { PaginationType } from "@/types/api.type";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteProjectMutationFn } from "@/lib/api";
import { toast } from "@/hooks/use-toast";

export function NavProjects() {
  const navigate = useNavigate();
  const location = useLocation();
  const pathname = location.pathname;

  const queryClient = useQueryClient();
  const workspaceId = useWorkspaceId();

  const { isMobile } = useSidebar();
  const { onOpen } = useCreateProjectDialog();
  const { context, open, onOpenDialog, onCloseDialog } = useConfirmDialog();

  const [pageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const { mutate, isPending: isLoading } = useMutation({
    mutationFn: deleteProjectMutationFn,
  });

  const { data, isPending, isFetching, isError } =
    useGetProjectsInWorkspaceQuery({
      workspaceId,
      pageSize,
      pageNumber,
    });

  const projects = data?.projects || [];
  const pagination = data?.pagination || ({} as PaginationType);
  const totalProjects = pagination?.totalCount ?? projects.length;
  const hasMore = pagination?.totalPages > pageNumber;

  const fetchNextPage = () => {
    if (!hasMore || isFetching) return;
    setPageSize((prev) => prev + 5);
  };

  const handleConfirm = () => {
    if (!context) return;
    mutate(
      {
        workspaceId,
        projectId: context?._id,
      },
      {
        onSuccess: (data) => {
          queryClient.invalidateQueries({
            queryKey: ["allprojects", workspaceId],
          });
          toast({
            title: "Success",
            description: data.message,
            variant: "success",
          });

          navigate(`/workspace/${workspaceId}`);
          setTimeout(() => onCloseDialog(), 100);
        },
        onError: (error) => {
          toast({
            title: "Error",
            description: error.message,
            variant: "destructive",
          });
        },
      }
    );
  };

  return (
    <>
      <SidebarGroup className="group-data-[collapsible=icon]:hidden">
        <SidebarGroupLabel className="w-full justify-between pr-0 text-[11px] uppercase tracking-wider font-medium text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span>Projects</span>
            {totalProjects > 0 && (
              <span className="font-mono text-[10px] text-muted-foreground/80">
                {totalProjects}
              </span>
            )}
          </span>

          <PermissionsGuard requiredPermission={Permissions.CREATE_PROJECT}>
            <button
              onClick={onOpen}
              type="button"
              aria-label="Create project"
              className="flex size-5 items-center justify-center rounded border border-sidebar-border hover:bg-sidebar-accent transition-colors"
            >
              <Plus className="size-3.5" />
            </button>
          </PermissionsGuard>
        </SidebarGroupLabel>

        <SidebarMenu className="pb-2">
          {isError ? (
            <div className="px-2 py-1.5 text-xs text-destructive">
              Failed to load projects
            </div>
          ) : null}

          {isPending ? (
            <div className="flex items-center justify-center py-4">
              <Loader className="size-4 animate-spin text-muted-foreground" />
            </div>
          ) : null}

          {!isPending && !isError && projects.length === 0 ? (
            <div className="px-2 py-2 space-y-2">
              <p className="text-xs leading-relaxed text-muted-foreground">
                No projects yet. Create one to organize sprints and tasks.
              </p>
              <PermissionsGuard requiredPermission={Permissions.CREATE_PROJECT}>
                <Button
                  variant="link"
                  type="button"
                  className="h-auto p-0 text-xs underline underline-offset-4 font-medium"
                  onClick={onOpen}
                >
                  Create a project
                  <ArrowRight className="ml-1 size-3.5" />
                </Button>
              </PermissionsGuard>
            </div>
          ) : (
            projects.map((item) => {
              const projectUrl = `/workspace/${workspaceId}/project/${item._id}`;
              const isActive = projectUrl === pathname;

              return (
                <SidebarMenuItem key={item._id}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive}
                    className="relative data-[active=true]:font-medium data-[active=true]:before:absolute data-[active=true]:before:left-0 data-[active=true]:before:top-1.5 data-[active=true]:before:bottom-1.5 data-[active=true]:before:w-[2.5px] data-[active=true]:before:rounded-full data-[active=true]:before:bg-sidebar-primary"
                  >
                    <Link
                      to={projectUrl}
                      aria-current={isActive ? "page" : undefined}
                      className="text-[13.5px]"
                    >
                      <ProjectIcon value={item.emoji} size="xs" />
                      <span className="truncate">{item.name}</span>
                    </Link>
                  </SidebarMenuButton>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <SidebarMenuAction showOnHover>
                        <MoreHorizontal />
                        <span className="sr-only">Project actions</span>
                      </SidebarMenuAction>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      className="w-48 rounded-lg"
                      side={isMobile ? "bottom" : "right"}
                      align={isMobile ? "end" : "start"}
                    >
                      <DropdownMenuItem
                        disabled={projectUrl === pathname}
                        className="cursor-pointer"
                        onClick={() => navigate(projectUrl)}
                      >
                        <Folder className="text-muted-foreground" />
                        <span>
                          {projectUrl === pathname
                            ? "Current project"
                            : "View Project"}
                        </span>
                      </DropdownMenuItem>

                      <PermissionsGuard
                        requiredPermission={Permissions.DELETE_PROJECT}
                      >
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          disabled={isLoading}
                          className="cursor-pointer text-destructive focus:text-destructive"
                          onClick={() => onOpenDialog(item)}
                        >
                          <Trash2 className="size-4" />
                          <span>Delete Project</span>
                        </DropdownMenuItem>
                      </PermissionsGuard>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </SidebarMenuItem>
              );
            })
          )}

          {hasMore && (
            <SidebarMenuItem>
              <SidebarMenuButton
                className="text-muted-foreground hover:text-sidebar-accent-foreground"
                disabled={isFetching}
                onClick={fetchNextPage}
              >
                <MoreHorizontal className="size-4" />
                <span className="text-xs">
                  {isFetching ? "Loading..." : "Load more projects"}
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}
        </SidebarMenu>
      </SidebarGroup>

      <ConfirmDialog
        isOpen={open}
        isLoading={isLoading}
        onClose={onCloseDialog}
        onConfirm={handleConfirm}
        title="Delete Project"
        description={`Are you sure you want to delete ${
          context?.name || "this item"
        }? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
      />
    </>
  );
}
