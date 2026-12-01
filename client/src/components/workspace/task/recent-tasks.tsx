import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { TaskPriorityEnum, TaskStatusEnum } from "@/constant";
import useWorkspaceId from "@/hooks/use-workspace-id";
import { getAllTasksQueryFn } from "@/lib/api";
import {
  getAvatarColor,
  getAvatarFallbackText,
  transformStatusEnum,
} from "@/lib/helper";
import { TaskType } from "@/types/api.type";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { CheckSquare, Loader } from "lucide-react";
import { useTaskDetailDrawer } from "@/hooks/use-task-detail-drawer";

const PRIORITY_DOT: Record<string, string> = {
  [TaskPriorityEnum.URGENT]: "bg-rose-500",
  [TaskPriorityEnum.HIGH]: "bg-amber-500",
  [TaskPriorityEnum.MEDIUM]: "bg-blue-500",
  [TaskPriorityEnum.LOW]: "bg-zinc-400",
};

const RecentTasks = () => {
  const workspaceId = useWorkspaceId();
  const { openTask } = useTaskDetailDrawer();

  const { data, isLoading } = useQuery({
    queryKey: ["all-tasks", workspaceId],
    queryFn: () =>
      getAllTasksQueryFn({
        workspaceId,
        pageSize: 8,
        pageNumber: 1,
      }),
    staleTime: 0,
    enabled: !!workspaceId,
  });

  const tasks: TaskType[] = data?.tasks || [];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-10 rounded-xl border bg-card">
        <Loader className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-card/50 py-10 px-4 text-center">
        <CheckSquare className="h-7 w-7 text-muted-foreground mb-2" />
        <p className="text-sm font-medium">No tasks logged yet</p>
        <p className="text-xs text-muted-foreground mt-1">
          Tasks created in your projects will stream here in real time.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border bg-card divide-y">
      {tasks.map((task) => {
        const name = task?.assignedTo?.name || "";
        const initials = getAvatarFallbackText(name);
        const avatarColor = getAvatarColor(name);

        return (
          <div
            key={task._id}
            onClick={() => openTask(task)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && openTask(task)}
            className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 px-4 py-3 hover:bg-muted/40 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <span className="font-mono text-[11px] text-muted-foreground shrink-0 rounded border bg-muted/40 px-1.5 py-0.5">
                {task.taskCode}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium truncate text-foreground">
                  {task.title}
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {task.dueDate
                    ? `Due ${format(new Date(task.dueDate), "MMM d, yyyy")}`
                    : "No due date"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="hidden md:flex items-center gap-1.5 text-xs text-muted-foreground min-w-[70px]">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    PRIORITY_DOT[task.priority] || "bg-zinc-400"
                  }`}
                />
                <span>{transformStatusEnum(task.priority)}</span>
              </div>

              <Badge
                variant={TaskStatusEnum[task.status]}
                className="text-[11px] font-medium px-2 py-0.5 border-0 shadow-none"
              >
                {transformStatusEnum(task.status)}
              </Badge>

              {name ? (
                <Avatar className="h-6 w-6" title={name}>
                  <AvatarImage
                    src={task.assignedTo?.profilePicture || ""}
                    alt={name}
                  />
                  <AvatarFallback className={`text-[10px] ${avatarColor}`}>
                    {initials}
                  </AvatarFallback>
                </Avatar>
              ) : (
                <span className="h-6 w-6 rounded-full border border-dashed" />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default RecentTasks;
