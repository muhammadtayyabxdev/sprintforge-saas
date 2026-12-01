import { useState } from "react";
import { useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, isBefore, startOfDay } from "date-fns";
import { Calendar, GripVertical, Loader } from "lucide-react";
import useWorkspaceId from "@/hooks/use-workspace-id";
import { getAllTasksQueryFn, updateTaskStatusMutationFn } from "@/lib/api";
import {
  TaskPriorityEnum,
  TaskStatusEnum,
  TaskStatusEnumType,
} from "@/constant";
import { TaskType } from "@/types/api.type";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getAvatarColor, getAvatarFallbackText } from "@/lib/helper";
import { toast } from "@/hooks/use-toast";
import { ProjectIcon } from "../project/project-icon";
import { useTaskDetailDrawer } from "@/hooks/use-task-detail-drawer";

const COLUMNS: {
  id: TaskStatusEnumType;
  label: string;
  dotColor: string;
}[] = [
  { id: TaskStatusEnum.BACKLOG, label: "Backlog", dotColor: "bg-zinc-400" },
  { id: TaskStatusEnum.TODO, label: "To Do", dotColor: "bg-blue-500" },
  {
    id: TaskStatusEnum.IN_PROGRESS,
    label: "In Progress",
    dotColor: "bg-amber-500",
  },
  {
    id: TaskStatusEnum.IN_REVIEW,
    label: "In Review",
    dotColor: "bg-zinc-700 dark:bg-zinc-300",
  },
  { id: TaskStatusEnum.DONE, label: "Done", dotColor: "bg-emerald-500" },
];

const PRIORITY_DOT: Record<string, string> = {
  [TaskPriorityEnum.URGENT]: "bg-rose-500",
  [TaskPriorityEnum.HIGH]: "bg-amber-500",
  [TaskPriorityEnum.MEDIUM]: "bg-blue-500",
  [TaskPriorityEnum.LOW]: "bg-zinc-400",
};

const TaskKanbanBoard = () => {
  const { projectId } = useParams();
  const workspaceId = useWorkspaceId();
  const queryClient = useQueryClient();
  const { openTask } = useTaskDetailDrawer();

  const [draggedTask, setDraggedTask] = useState<TaskType | null>(null);
  const [activeColumn, setActiveColumn] = useState<TaskStatusEnumType | null>(
    null
  );

  const { data, isLoading } = useQuery({
    queryKey: ["all-tasks", workspaceId, "kanban", projectId],
    queryFn: () =>
      getAllTasksQueryFn({
        workspaceId,
        projectId,
        pageSize: 100,
        pageNumber: 1,
      }),
    enabled: !!workspaceId,
    staleTime: 0,
  });

  const { mutate: moveTask } = useMutation({
    mutationFn: updateTaskStatusMutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["all-tasks", workspaceId] });
      queryClient.invalidateQueries({
        queryKey: ["workspace-analytics", workspaceId],
      });
      queryClient.invalidateQueries({ queryKey: ["project-analytics"] });
      queryClient.invalidateQueries({
        queryKey: ["workspace-activity", workspaceId],
      });
    },
    onError: (error) => {
      toast({
        title: "Status update failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const tasks = data?.tasks || [];

  const handleDrop = (targetStatus: TaskStatusEnumType) => {
    setActiveColumn(null);
    if (!draggedTask || draggedTask.status === targetStatus) {
      setDraggedTask(null);
      return;
    }

    const targetProjectId = projectId || draggedTask.project?._id;
    if (!targetProjectId) {
      setDraggedTask(null);
      return;
    }

    moveTask({
      taskId: draggedTask._id,
      projectId: targetProjectId,
      workspaceId,
      status: targetStatus,
    });
    setDraggedTask(null);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto pb-4">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 lg:min-w-[1020px] gap-3">
        {COLUMNS.map((col) => {
        const columnTasks = tasks.filter((t) => t.status === col.id);
        const isOver = activeColumn === col.id;

        return (
          <div
            key={col.id}
            onDragOver={(e) => {
              e.preventDefault();
              if (activeColumn !== col.id) setActiveColumn(col.id);
            }}
            onDragLeave={() => {
              if (activeColumn === col.id) setActiveColumn(null);
            }}
            onDrop={() => handleDrop(col.id)}
            className={`flex flex-col rounded-xl border bg-muted/40 p-2.5 min-h-[400px] transition-colors ${
              isOver
                ? "border-foreground/50 bg-accent/60"
                : "border-border"
            }`}
          >
            <div className="flex items-center justify-between px-1 pb-2.5 mb-2.5 border-b">
              <div className="flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${col.dotColor}`} />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-foreground">
                  {col.label}
                </span>
              </div>
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {columnTasks.length}
              </span>
            </div>

            <div className="flex flex-col gap-2 flex-1">
              {columnTasks.length === 0 ? (
                <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground p-4 text-center">
                  Drop tasks here
                </div>
              ) : (
                columnTasks.map((task) => {
                  const assigneeName = task.assignedTo?.name || "";
                  const overdue =
                    task.dueDate &&
                    task.status !== TaskStatusEnum.DONE &&
                    isBefore(
                      new Date(task.dueDate),
                      startOfDay(new Date())
                    );

                  return (
                    <div
                      key={task._id}
                      draggable
                      onDragStart={() => setDraggedTask(task)}
                      onDragEnd={() => {
                        setDraggedTask(null);
                        setActiveColumn(null);
                      }}
                      className="group cursor-grab active:cursor-grabbing rounded-lg border bg-card p-3 transition-colors hover:border-foreground/30"
                    >
                      <div className="flex items-center justify-between gap-1.5 mb-2">
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {task.taskCode}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                PRIORITY_DOT[task.priority] || "bg-zinc-400"
                              }`}
                            />
                            {task.priority}
                          </span>
                          <GripVertical className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => openTask(task)}
                        className="text-left w-full text-[13px] font-medium leading-snug line-clamp-2 mb-2.5 text-foreground hover:underline underline-offset-4"
                      >
                        {task.title}
                      </button>

                      {!projectId && task.project && (
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-2.5">
                          <ProjectIcon value={task.project.emoji} size="xs" />
                          <span className="truncate">{task.project.name}</span>
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-2 border-t text-[11px] text-muted-foreground">
                        {task.dueDate ? (
                          <span
                            className={`flex items-center gap-1 tabular-nums ${
                              overdue ? "text-rose-500 font-medium" : ""
                            }`}
                          >
                            <Calendar className="h-3 w-3" />
                            {format(new Date(task.dueDate), "MMM d")}
                          </span>
                        ) : (
                          <span>No due date</span>
                        )}

                        {assigneeName && (
                          <Avatar className="h-5 w-5" title={assigneeName}>
                            <AvatarImage
                              src={task.assignedTo?.profilePicture || ""}
                              alt={assigneeName}
                            />
                            <AvatarFallback
                              className={`text-[9px] ${getAvatarColor(
                                assigneeName
                              )}`}
                            >
                              {getAvatarFallbackText(assigneeName)}
                            </AvatarFallback>
                          </Avatar>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
      </div>
    </div>
  );
};

export default TaskKanbanBoard;
