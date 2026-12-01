import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  CheckSquare,
  GitBranch,
  LayoutDashboard,
  Moon,
  Plus,
  Settings,
  Sun,
  Users,
} from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import useWorkspaceId from "@/hooks/use-workspace-id";
import useGetProjectsInWorkspaceQuery from "@/hooks/api/use-get-projects";
import { getAllTasksQueryFn, getWorkspaceSprintsQueryFn } from "@/lib/api";
import { useTaskDetailDrawer } from "@/hooks/use-task-detail-drawer";
import useCreateProjectDialog from "@/hooks/use-create-project-dialog";
import { useTheme } from "@/context/theme-provider";
import { ProjectIcon } from "./workspace/project/project-icon";

const CommandPalette = ({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) => {
  const navigate = useNavigate();
  const workspaceId = useWorkspaceId();
  const { openTask } = useTaskDetailDrawer();
  const { onOpen: openNewProject } = useCreateProjectDialog();
  const { resolvedTheme, setTheme } = useTheme();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [open, onOpenChange]);

  const { data: projectsData } = useGetProjectsInWorkspaceQuery({
    workspaceId,
    pageSize: 20,
    pageNumber: 1,
    skip: !workspaceId || !open,
  });

  const { data: tasksData } = useQuery({
    queryKey: ["all-tasks", workspaceId, "palette"],
    queryFn: () =>
      getAllTasksQueryFn({ workspaceId, pageSize: 25, pageNumber: 1 }),
    enabled: Boolean(workspaceId && open),
  });

  const { data: sprintsData } = useQuery({
    queryKey: ["sprints", workspaceId],
    queryFn: () => getWorkspaceSprintsQueryFn(workspaceId),
    enabled: Boolean(workspaceId && open),
  });

  const projects = projectsData?.projects || [];
  const tasks = tasksData?.tasks || [];
  const sprints = sprintsData?.sprints || [];

  const runAction = (fn: () => void) => {
    onOpenChange(false);
    fn();
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder="Jump to project, open task, or run command..." />
      <CommandList>
        <CommandEmpty>No matching workspace items found.</CommandEmpty>

        <CommandGroup heading="Workspace Navigation">
          <CommandItem
            onSelect={() =>
              runAction(() => navigate(`/workspace/${workspaceId}`))
            }
          >
            <LayoutDashboard className="mr-2 h-4 w-4" />
            <span>Overview Dashboard</span>
          </CommandItem>
          <CommandItem
            onSelect={() =>
              runAction(() => navigate(`/workspace/${workspaceId}/sprints`))
            }
          >
            <GitBranch className="mr-2 h-4 w-4" />
            <span>Sprints &amp; Burndown</span>
          </CommandItem>
          <CommandItem
            onSelect={() =>
              runAction(() => navigate(`/workspace/${workspaceId}/tasks`))
            }
          >
            <CheckSquare className="mr-2 h-4 w-4" />
            <span>All Tasks &amp; Kanban Board</span>
          </CommandItem>
          <CommandItem
            onSelect={() =>
              runAction(() => navigate(`/workspace/${workspaceId}/reports`))
            }
          >
            <BarChart3 className="mr-2 h-4 w-4" />
            <span>Reports &amp; Velocity Analytics</span>
          </CommandItem>
          <CommandItem
            onSelect={() =>
              runAction(() => navigate(`/workspace/${workspaceId}/members`))
            }
          >
            <Users className="mr-2 h-4 w-4" />
            <span>Team Members &amp; Invites</span>
          </CommandItem>
          <CommandItem
            onSelect={() =>
              runAction(() => navigate(`/workspace/${workspaceId}/settings`))
            }
          >
            <Settings className="mr-2 h-4 w-4" />
            <span>Workspace Settings</span>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Quick Actions">
          <CommandItem onSelect={() => runAction(() => openNewProject())}>
            <Plus className="mr-2 h-4 w-4" />
            <span>Create New Project</span>
          </CommandItem>
          <CommandItem
            onSelect={() =>
              runAction(() =>
                setTheme(resolvedTheme === "dark" ? "light" : "dark")
              )
            }
          >
            {resolvedTheme === "dark" ? (
              <Sun className="mr-2 h-4 w-4" />
            ) : (
              <Moon className="mr-2 h-4 w-4" />
            )}
            <span>
              Switch to {resolvedTheme === "dark" ? "Light" : "Dark"} Mode
            </span>
          </CommandItem>
        </CommandGroup>

        {sprints.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Sprints">
              {sprints.map((sprint) => (
                <CommandItem
                  key={sprint._id}
                  onSelect={() =>
                    runAction(() =>
                      navigate(`/workspace/${workspaceId}/sprints`)
                    )
                  }
                >
                  <GitBranch className="mr-2 h-4 w-4 text-muted-foreground" />
                  <span className="truncate">{sprint.name}</span>
                  <span className="ml-auto font-mono text-[10px] text-muted-foreground">
                    {sprint.status}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {projects.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Projects">
              {projects.map((project) => (
                <CommandItem
                  key={project._id}
                  onSelect={() =>
                    runAction(() =>
                      navigate(
                        `/workspace/${workspaceId}/project/${project._id}`
                      )
                    )
                  }
                >
                  <ProjectIcon
                    value={project.emoji}
                    size="xs"
                    className="mr-2"
                  />
                  <span>{project.name}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {tasks.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Tasks">
              {tasks.map((task) => (
                <CommandItem
                  key={task._id}
                  onSelect={() => runAction(() => openTask(task))}
                >
                  <span className="mr-2 font-mono text-[11px] text-muted-foreground">
                    {task.taskCode}
                  </span>
                  <span className="truncate">{task.title}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
};

export default CommandPalette;
