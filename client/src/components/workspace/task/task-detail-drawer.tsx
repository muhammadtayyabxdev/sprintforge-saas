import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, formatDistanceToNow } from "date-fns";
import {
  CheckSquare,
  Download,
  FileText,
  Loader,
  MessageSquare,
  Paperclip,
  Plus,
  Send,
  Trash2,
  Upload,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTaskDetailDrawer } from "@/hooks/use-task-detail-drawer";
import useWorkspaceId from "@/hooks/use-workspace-id";
import { useAuthContext } from "@/context/auth-provider";
import useGetWorkspaceMembers from "@/hooks/api/use-get-workspace-members";
import {
  addSubtaskMutationFn,
  createTaskCommentMutationFn,
  deleteSubtaskMutationFn,
  deleteTaskAttachmentMutationFn,
  deleteTaskCommentMutationFn,
  editTaskMutationFn,
  getTaskAttachmentDownloadUrl,
  getTaskByIdQueryFn,
  getTaskCommentsQueryFn,
  getWorkspaceSprintsQueryFn,
  toggleSubtaskMutationFn,
  updateTaskStatusMutationFn,
  uploadTaskAttachmentMutationFn,
} from "@/lib/api";
import {
  TaskPriorityEnum,
  TaskPriorityEnumType,
  TaskStatusEnum,
} from "@/constant";
import {
  getAvatarColor,
  getAvatarFallbackText,
  transformStatusEnum,
} from "@/lib/helper";
import { ProjectIcon } from "../project/project-icon";
import { toast } from "@/hooks/use-toast";

const formatBytes = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const TaskDetailDrawer = () => {
  const { selectedTask, closeTask } = useTaskDetailDrawer();
  const workspaceId = useWorkspaceId();
  const queryClient = useQueryClient();
  const { user } = useAuthContext();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [subtaskTitle, setSubtaskTitle] = useState("");
  const [commentText, setCommentText] = useState("");

  const taskId = selectedTask?._id || "";
  const projectId = selectedTask?.project?._id || "";

  const { data: detailData } = useQuery({
    queryKey: ["task-detail", workspaceId, taskId],
    queryFn: () =>
      getTaskByIdQueryFn({
        workspaceId,
        projectId,
        taskId,
      }),
    enabled: Boolean(selectedTask && workspaceId && projectId && taskId),
    staleTime: 0,
  });

  const { data: commentsData, isLoading: commentsLoading } = useQuery({
    queryKey: ["task-comments", workspaceId, taskId],
    queryFn: () => getTaskCommentsQueryFn({ workspaceId, taskId }),
    enabled: Boolean(selectedTask && workspaceId && taskId),
    staleTime: 0,
  });

  const { data: membersData } = useGetWorkspaceMembers(workspaceId);
  const { data: sprintsData } = useQuery({
    queryKey: ["sprints", workspaceId],
    queryFn: () => getWorkspaceSprintsQueryFn(workspaceId),
    enabled: Boolean(selectedTask && workspaceId),
  });

  const task = detailData?.task || selectedTask;
  const members = membersData?.members || [];
  const sprints = sprintsData?.sprints || [];

  const subtasks = task?.subtasks || [];
  const completedCount = subtasks.filter((s) => s.completed).length;
  const subtaskPct =
    subtasks.length > 0
      ? Math.round((completedCount / subtasks.length) * 100)
      : 0;
  const attachments = task?.attachments || [];
  const comments = commentsData?.comments || [];

  const invalidateTask = () => {
    queryClient.invalidateQueries({
      queryKey: ["task-detail", workspaceId, taskId],
    });
    queryClient.invalidateQueries({ queryKey: ["all-tasks", workspaceId] });
    queryClient.invalidateQueries({
      queryKey: ["workspace-analytics", workspaceId],
    });
    queryClient.invalidateQueries({
      queryKey: ["workspace-reports", workspaceId],
    });
    queryClient.invalidateQueries({ queryKey: ["sprints", workspaceId] });
    queryClient.invalidateQueries({
      queryKey: ["workspace-activity", workspaceId],
    });
  };

  const { mutate: updateStatus } = useMutation({
    mutationFn: updateTaskStatusMutationFn,
    onSuccess: invalidateTask,
    onError: (err) => {
      toast({
        title: "Status update failed",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const { mutate: updateTaskFields, isPending: updatingTask } = useMutation({
    mutationFn: editTaskMutationFn,
    onSuccess: () => {
      invalidateTask();
      toast({
        title: "Task updated",
        description: "Changes saved.",
        variant: "success",
      });
    },
    onError: (err) => {
      toast({
        title: "Update failed",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const { mutate: addSubtask, isPending: addingSubtask } = useMutation({
    mutationFn: addSubtaskMutationFn,
    onSuccess: () => {
      setSubtaskTitle("");
      invalidateTask();
    },
    onError: (err) => {
      toast({
        title: "Could not add subtask",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const { mutate: toggleSubtask } = useMutation({
    mutationFn: toggleSubtaskMutationFn,
    onSuccess: invalidateTask,
  });

  const { mutate: deleteSubtask } = useMutation({
    mutationFn: deleteSubtaskMutationFn,
    onSuccess: invalidateTask,
  });

  const { mutate: uploadAttachment, isPending: uploadingAttachment } =
    useMutation({
      mutationFn: uploadTaskAttachmentMutationFn,
      onSuccess: () => {
        invalidateTask();
        if (fileInputRef.current) fileInputRef.current.value = "";
        toast({
          title: "File attached",
          description: "Attachment uploaded and verified.",
          variant: "success",
        });
      },
      onError: (err) => {
        if (fileInputRef.current) fileInputRef.current.value = "";
        toast({
          title: "Upload rejected",
          description: err.message,
          variant: "destructive",
        });
      },
    });

  const { mutate: deleteAttachment } = useMutation({
    mutationFn: deleteTaskAttachmentMutationFn,
    onSuccess: () => {
      invalidateTask();
      toast({
        title: "Attachment removed",
        description: "File deleted from task.",
        variant: "success",
      });
    },
  });

  const { mutate: postComment, isPending: postingComment } = useMutation({
    mutationFn: createTaskCommentMutationFn,
    onSuccess: () => {
      setCommentText("");
      queryClient.invalidateQueries({
        queryKey: ["task-comments", workspaceId, taskId],
      });
    },
    onError: (err) => {
      toast({
        title: "Could not post comment",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const { mutate: deleteComment } = useMutation({
    mutationFn: deleteTaskCommentMutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["task-comments", workspaceId, taskId],
      });
    },
  });

  const handleInlineFieldChange = (patch: {
    priority?: TaskPriorityEnumType;
    assignedTo?: string | null;
    dueDate?: string | null;
    sprint?: string | null;
  }) => {
    if (!task || !task.project?._id) return;
    updateTaskFields({
      taskId: task._id,
      projectId: task.project._id,
      workspaceId,
      data: {
        title: task.title,
        description: task.description || "",
        status: task.status,
        priority: patch.priority ?? task.priority,
        assignedTo:
          patch.assignedTo !== undefined
            ? patch.assignedTo
            : task.assignedTo?._id ?? null,
        dueDate:
          patch.dueDate !== undefined ? patch.dueDate : task.dueDate ?? null,
        sprint:
          patch.sprint !== undefined ? patch.sprint : task.sprint?._id ?? null,
      },
    });
  };

  const handleAddSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subtaskTitle.trim() || addingSubtask || !task) return;
    addSubtask({ workspaceId, taskId: task._id, title: subtaskTitle.trim() });
  };

  const handlePostComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || postingComment || !task) return;
    postComment({ workspaceId, taskId: task._id, content: commentText.trim() });
  };

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !task) return;
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Maximum attachment size is 5 MB.",
        variant: "destructive",
      });
      e.target.value = "";
      return;
    }
    uploadAttachment({ workspaceId, taskId: task._id, file });
  };

  return (
    <Sheet
      open={Boolean(selectedTask)}
      onOpenChange={(open) => !open && closeTask()}
    >
      <SheetContent
        side="right"
        className="w-full sm:max-w-lg overflow-y-auto scrollbar p-0"
      >
        {task && (
          <div className="flex flex-col min-h-full">
            <SheetHeader className="p-6 pb-4 border-b space-y-2 text-left">
              <div className="flex items-center gap-2 pr-6">
                <span className="font-mono text-xs text-muted-foreground rounded border bg-muted/40 px-1.5 py-0.5">
                  {task.taskCode}
                </span>
                {task.project && (
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <ProjectIcon value={task.project.emoji} size="xs" />
                    <span className="truncate">{task.project.name}</span>
                  </div>
                )}
              </div>
              <SheetTitle className="text-lg font-semibold leading-snug tracking-tight">
                {task.title}
              </SheetTitle>
              <SheetDescription className="text-xs leading-relaxed">
                {task.description || "No detailed description provided."}
              </SheetDescription>
            </SheetHeader>

            {/* Inline Editable Metadata Grid */}
            <div className="grid grid-cols-2 gap-3 p-6 py-4 border-b bg-muted/20 text-xs">
              <div className="space-y-1">
                <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  Status
                </span>
                <Select
                  value={task.status}
                  onValueChange={(nextStatus) => {
                    if (task.project?._id) {
                      updateStatus({
                        taskId: task._id,
                        projectId: task.project._id,
                        workspaceId,
                        status: nextStatus,
                      });
                    }
                  }}
                >
                  <SelectTrigger className="h-8 text-xs bg-card">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(TaskStatusEnum).map((s) => (
                      <SelectItem key={s} value={s} className="text-xs">
                        {transformStatusEnum(s)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  Priority
                </span>
                <Select
                  disabled={updatingTask}
                  value={task.priority}
                  onValueChange={(nextPriority) =>
                    handleInlineFieldChange({
                      priority: nextPriority as TaskPriorityEnumType,
                    })
                  }
                >
                  <SelectTrigger className="h-8 text-xs bg-card">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(TaskPriorityEnum).map((p) => (
                      <SelectItem key={p} value={p} className="text-xs">
                        {transformStatusEnum(p)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  Assignee
                </span>
                <Select
                  disabled={updatingTask}
                  value={task.assignedTo?._id || "unassigned"}
                  onValueChange={(val) =>
                    handleInlineFieldChange({
                      assignedTo: val === "unassigned" ? null : val,
                    })
                  }
                >
                  <SelectTrigger className="h-8 text-xs bg-card">
                    <SelectValue placeholder="Unassigned" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unassigned" className="text-xs">
                      Unassigned
                    </SelectItem>
                    {members.map((m) => (
                      <SelectItem
                        key={m.userId._id}
                        value={m.userId._id}
                        className="text-xs"
                      >
                        {m.userId.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  Due Date
                </span>
                <Input
                  type="date"
                  disabled={updatingTask}
                  value={
                    task.dueDate
                      ? format(new Date(task.dueDate), "yyyy-MM-dd")
                      : ""
                  }
                  onChange={(e) =>
                    handleInlineFieldChange({
                      dueDate: e.target.value
                        ? new Date(`${e.target.value}T12:00:00Z`).toISOString()
                        : null,
                    })
                  }
                  className="h-8 text-xs bg-card tabular-nums"
                />
              </div>

              <div className="col-span-2 space-y-1">
                <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  Sprint
                </span>
                <Select
                  disabled={updatingTask}
                  value={task.sprint?._id || "backlog"}
                  onValueChange={(val) =>
                    handleInlineFieldChange({
                      sprint: val === "backlog" ? null : val,
                    })
                  }
                >
                  <SelectTrigger className="h-8 text-xs bg-card">
                    <SelectValue placeholder="Product Backlog" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="backlog" className="text-xs">
                      Product Backlog (No Sprint)
                    </SelectItem>
                    {sprints.map((sp) => (
                      <SelectItem key={sp._id} value={sp._id} className="text-xs">
                        {sp.name} ({sp.status})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Subtasks Checklist */}
            <div className="p-6 py-5 border-b space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckSquare className="h-4 w-4 text-muted-foreground" />
                  <h3 className="text-sm font-semibold tracking-tight">
                    Subtasks
                  </h3>
                </div>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {completedCount}/{subtasks.length}
                </span>
              </div>

              {subtasks.length > 0 && (
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${subtaskPct}%` }}
                  />
                </div>
              )}

              <div className="space-y-1.5">
                {subtasks.map((sub) => (
                  <div
                    key={sub._id}
                    className="group flex items-center justify-between gap-2 rounded-md border bg-card px-3 py-2 text-sm"
                  >
                    <label className="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer">
                      <Checkbox
                        checked={sub.completed}
                        onCheckedChange={(checked) =>
                          toggleSubtask({
                            workspaceId,
                            taskId: task._id,
                            subtaskId: sub._id,
                            completed: Boolean(checked),
                          })
                        }
                      />
                      <span
                        className={`truncate text-xs ${
                          sub.completed
                            ? "line-through text-muted-foreground"
                            : "text-foreground"
                        }`}
                      >
                        {sub.title}
                      </span>
                    </label>
                    <button
                      type="button"
                      aria-label="Delete subtask"
                      onClick={() =>
                        deleteSubtask({
                          workspaceId,
                          taskId: task._id,
                          subtaskId: sub._id,
                        })
                      }
                      className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddSubtask} className="flex gap-2 pt-1">
                <Input
                  value={subtaskTitle}
                  onChange={(e) => setSubtaskTitle(e.target.value)}
                  placeholder="Add a subtask..."
                  className="h-8 text-xs"
                />
                <Button
                  type="submit"
                  size="sm"
                  variant="outline"
                  disabled={addingSubtask || !subtaskTitle.trim()}
                  className="h-8 px-2.5"
                >
                  {addingSubtask ? (
                    <Loader className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                </Button>
              </form>
            </div>

            {/* File Attachments */}
            <div className="p-6 py-5 border-b space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Paperclip className="h-4 w-4 text-muted-foreground" />
                  <h3 className="text-sm font-semibold tracking-tight">
                    Attachments
                  </h3>
                  <span className="font-mono text-xs text-muted-foreground">
                    ({attachments.length})
                  </span>
                </div>

                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".png,.jpg,.jpeg,.gif,.webp,.pdf,.docx,.xlsx,.zip,.txt,.csv,.md"
                    className="hidden"
                    onChange={handleFileSelected}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={uploadingAttachment}
                    onClick={() => fileInputRef.current?.click()}
                    className="h-7 gap-1.5 text-xs"
                  >
                    {uploadingAttachment ? (
                      <Loader className="h-3 w-3 animate-spin" />
                    ) : (
                      <Upload className="h-3 w-3" />
                    )}
                    Attach File
                  </Button>
                </div>
              </div>

              {attachments.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No attachments yet. Max 5 MB (PNG, JPG, PDF, DOCX, CSV, TXT).
                </p>
              ) : (
                <div className="space-y-1.5">
                  {attachments.map((att) => (
                    <div
                      key={att._id}
                      className="flex items-center justify-between gap-2 rounded-md border bg-card px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <span className="truncate font-medium">
                          {att.originalName}
                        </span>
                        <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                          {formatBytes(att.size)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <a
                          href={getTaskAttachmentDownloadUrl(
                            workspaceId,
                            task._id,
                            att._id
                          )}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                          aria-label={`Download ${att.originalName}`}
                        >
                          <Download className="h-3.5 w-3.5" />
                        </a>
                        <button
                          type="button"
                          aria-label={`Delete ${att.originalName}`}
                          onClick={() =>
                            deleteAttachment({
                              workspaceId,
                              taskId: task._id,
                              attachmentId: att._id,
                            })
                          }
                          className="rounded p-1 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Real-Time Discussion */}
            <div className="p-6 py-5 flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-muted-foreground" />
                  <h3 className="text-sm font-semibold tracking-tight">
                    Discussion
                  </h3>
                  <span className="font-mono text-xs text-muted-foreground">
                    ({comments.length})
                  </span>
                </div>

                {commentsLoading ? (
                  <div className="flex justify-center py-4">
                    <Loader className="h-4 w-4 animate-spin text-muted-foreground" />
                  </div>
                ) : comments.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-2">
                    No comments yet. Start a thread below.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {comments.map((comment) => {
                      const authorName = comment.author?.name || "Member";
                      const canDelete = comment.author?._id === user?._id;
                      return (
                        <div
                          key={comment._id}
                          className="group rounded-lg border bg-card p-3 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <Avatar className="h-5 w-5">
                                <AvatarImage
                                  src={comment.author?.profilePicture || ""}
                                  alt={authorName}
                                />
                                <AvatarFallback
                                  className={`text-[9px] ${getAvatarColor(
                                    authorName
                                  )}`}
                                >
                                  {getAvatarFallbackText(authorName)}
                                </AvatarFallback>
                              </Avatar>
                              <span className="text-xs font-medium">
                                {authorName}
                              </span>
                              <span className="text-[11px] text-muted-foreground tabular-nums">
                                {formatDistanceToNow(
                                  new Date(comment.createdAt),
                                  { addSuffix: true }
                                )}
                              </span>
                            </div>

                            {canDelete && (
                              <button
                                type="button"
                                aria-label="Delete comment"
                                onClick={() =>
                                  deleteComment({
                                    workspaceId,
                                    taskId: task._id,
                                    commentId: comment._id,
                                  })
                                }
                                className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                          <p className="text-xs leading-relaxed text-foreground whitespace-pre-wrap">
                            {comment.content}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <form
                onSubmit={handlePostComment}
                className="space-y-2 pt-2 border-t"
              >
                <Textarea
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  rows={2}
                  placeholder="Write an update or @mention a decision..."
                  className="text-xs resize-none"
                />
                <div className="flex justify-end">
                  <Button
                    type="submit"
                    size="sm"
                    disabled={postingComment || !commentText.trim()}
                    className="h-8 gap-1.5"
                  >
                    {postingComment ? (
                      <Loader className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    Comment
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
};

export default TaskDetailDrawer;
