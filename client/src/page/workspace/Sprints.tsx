import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  GitBranch,
  Loader,
  Play,
  Plus,
  Trash2,
} from "lucide-react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import useWorkspaceId from "@/hooks/use-workspace-id";
import {
  assignTaskToSprintMutationFn,
  createSprintMutationFn,
  deleteSprintMutationFn,
  getAllTasksQueryFn,
  getWorkspaceSprintsQueryFn,
  updateSprintStatusMutationFn,
} from "@/lib/api";
import { SprintStatusType, SprintType, TaskType } from "@/types/api.type";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";
import { useTaskDetailDrawer } from "@/hooks/use-task-detail-drawer";
import { transformStatusEnum } from "@/lib/helper";

const createSprintSchema = z
  .object({
    name: z.string().trim().min(2, "Sprint name is required").max(120),
    goal: z.string().trim().max(500).optional(),
    startDate: z.string().min(1, "Start date is required"),
    endDate: z.string().min(1, "End date is required"),
  })
  .refine((d) => new Date(d.endDate) >= new Date(d.startDate), {
    message: "End date must be on or after start date",
    path: ["endDate"],
  });

const STATUS_BADGE: Record<SprintStatusType, string> = {
  ACTIVE:
    "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  PLANNING:
    "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/30",
  COMPLETED:
    "bg-zinc-500/10 text-zinc-700 dark:text-zinc-300 border-zinc-500/30",
};

const Sprints = () => {
  const workspaceId = useWorkspaceId();
  const queryClient = useQueryClient();
  const { openTask } = useTaskDetailDrawer();
  const [dialogOpen, setDialogOpen] = useState(false);

  const todayStr = format(new Date(), "yyyy-MM-dd");
  const twoWeeksStr = format(
    new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    "yyyy-MM-dd"
  );

  const form = useForm<z.infer<typeof createSprintSchema>>({
    resolver: zodResolver(createSprintSchema),
    defaultValues: {
      name: "",
      goal: "",
      startDate: todayStr,
      endDate: twoWeeksStr,
    },
  });

  const { data: sprintsData, isLoading: sprintsLoading } = useQuery({
    queryKey: ["sprints", workspaceId],
    queryFn: () => getWorkspaceSprintsQueryFn(workspaceId),
    enabled: Boolean(workspaceId),
  });

  const { data: tasksData, isLoading: tasksLoading } = useQuery({
    queryKey: ["all-tasks", workspaceId, "sprints-board"],
    queryFn: () =>
      getAllTasksQueryFn({ workspaceId, pageSize: 100, pageNumber: 1 }),
    enabled: Boolean(workspaceId),
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["sprints", workspaceId] });
    queryClient.invalidateQueries({ queryKey: ["all-tasks", workspaceId] });
    queryClient.invalidateQueries({
      queryKey: ["workspace-reports", workspaceId],
    });
    queryClient.invalidateQueries({
      queryKey: ["workspace-activity", workspaceId],
    });
  };

  const { mutate: createSprint, isPending: creating } = useMutation({
    mutationFn: createSprintMutationFn,
    onSuccess: () => {
      invalidateAll();
      form.reset({
        name: "",
        goal: "",
        startDate: todayStr,
        endDate: twoWeeksStr,
      });
      setDialogOpen(false);
      toast({
        title: "Sprint created",
        description: "New sprint is ready in Planning.",
        variant: "success",
      });
    },
    onError: (err) => {
      toast({
        title: "Could not create sprint",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const { mutate: updateStatus, isPending: updatingStatus } = useMutation({
    mutationFn: updateSprintStatusMutationFn,
    onSuccess: (res) => {
      invalidateAll();
      toast({
        title: `Sprint ${res.sprint.status.toLowerCase()}`,
        description:
          res.sprint.status === "COMPLETED" && res.movedToBacklogCount > 0
            ? `${res.movedToBacklogCount} unfinished task(s) rolled back to backlog.`
            : `"${res.sprint.name}" status updated.`,
        variant: "success",
      });
    },
    onError: (err) => {
      toast({
        title: "Status change failed",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const { mutate: assignTask } = useMutation({
    mutationFn: assignTaskToSprintMutationFn,
    onSuccess: () => {
      invalidateAll();
    },
    onError: (err) => {
      toast({
        title: "Failed to update sprint backlog",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const { mutate: deleteSprint } = useMutation({
    mutationFn: deleteSprintMutationFn,
    onSuccess: () => {
      invalidateAll();
      toast({
        title: "Sprint deleted",
        description: "Associated tasks were returned to backlog.",
        variant: "success",
      });
    },
    onError: (err) => {
      toast({
        title: "Delete failed",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const sprints: SprintType[] = sprintsData?.sprints || [];
  const allTasks: TaskType[] = tasksData?.tasks || [];

  const activeSprint = sprints.find((s) => s.status === "ACTIVE");
  const backlogTasks = allTasks.filter((t) => !t.sprint?._id);

  const renderSprintTasks = (sprint: SprintType) => {
    const sprintTasks = allTasks.filter((t) => t.sprint?._id === sprint._id);
    if (sprintTasks.length === 0) {
      return (
        <p className="text-xs text-muted-foreground py-3">
          No tasks assigned to this sprint yet. Add tasks from Backlog below.
        </p>
      );
    }

    return (
      <div className="divide-y rounded-lg border bg-background">
        {sprintTasks.map((task) => (
          <div
            key={task._id}
            className="flex items-center justify-between gap-3 px-3 py-2 text-xs hover:bg-muted/40 transition-colors"
          >
            <button
              type="button"
              onClick={() => openTask(task)}
              className="flex items-center gap-2 min-w-0 text-left flex-1"
            >
              <span className="font-mono text-[10px] text-muted-foreground shrink-0">
                {task.taskCode}
              </span>
              <span className="font-medium truncate">{task.title}</span>
            </button>
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-mono text-[10px] rounded border px-1.5 py-0.5 text-muted-foreground">
                {transformStatusEnum(task.status)}
              </span>
              {sprint.status !== "COMPLETED" && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-6 px-2 text-[11px] text-muted-foreground hover:text-foreground"
                  onClick={() =>
                    assignTask({
                      workspaceId,
                      sprintId: sprint._id,
                      taskId: task._id,
                      assign: false,
                    })
                  }
                >
                  Remove
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <main className="flex flex-1 flex-col gap-6 py-4 md:pt-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            Iteration Planning
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">Sprints</h1>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-1.5">
              <Plus className="h-4 w-4" />
              New Sprint
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Sprint</DialogTitle>
              <DialogDescription>
                Schedule a time-boxed iteration and assign backlog tasks.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit((values) =>
                  createSprint({ workspaceId, data: values })
                )}
                className="space-y-4"
              >
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">Sprint Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Sprint 27 — API Reliability" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="goal"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">Sprint Goal</FormLabel>
                      <FormControl>
                        <Textarea
                          rows={2}
                          placeholder="Key deliverable or milestone..."
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-3">
                  <FormField
                    control={form.control}
                    name="startDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Start Date</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="endDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">End Date</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={creating}>
                    {creating && <Loader className="h-4 w-4 animate-spin" />}
                    Create Sprint
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {sprintsLoading || tasksLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      ) : (
        <>
          {/* Active Sprint + Burndown */}
          {activeSprint ? (
            <section className="rounded-xl border bg-card p-5 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b pb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant="outline"
                      className={`font-mono text-[10px] ${
                        STATUS_BADGE[activeSprint.status]
                      }`}
                    >
                      {activeSprint.status}
                    </Badge>
                    <span className="flex items-center gap-1 font-mono text-[11px] text-muted-foreground tabular-nums">
                      <Calendar className="h-3.5 w-3.5" />
                      {format(new Date(activeSprint.startDate), "MMM d")} –{" "}
                      {format(new Date(activeSprint.endDate), "MMM d, yyyy")}
                    </span>
                  </div>
                  <h2 className="text-lg font-semibold tracking-tight">
                    {activeSprint.name}
                  </h2>
                  {activeSprint.goal && (
                    <p className="text-xs text-muted-foreground">
                      {activeSprint.goal}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    disabled={updatingStatus}
                    onClick={() =>
                      updateStatus({
                        workspaceId,
                        sprintId: activeSprint._id,
                        status: "COMPLETED",
                      })
                    }
                    className="gap-1.5"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Complete Sprint
                  </Button>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-12 items-start">
                <div className="lg:col-span-6 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold">Sprint Burndown</span>
                    <span className="font-mono text-muted-foreground tabular-nums">
                      {activeSprint.taskStats?.done || 0}/
                      {activeSprint.taskStats?.total || 0} completed
                    </span>
                  </div>
                  <div className="h-52 w-full rounded-lg border bg-background p-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={activeSprint.burndown || []}
                        margin={{ top: 8, right: 12, left: -24, bottom: 0 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          className="stroke-border"
                        />
                        <XAxis
                          dataKey="day"
                          tick={{ fontSize: 10 }}
                          stroke="hsl(var(--muted-foreground))"
                          tickLine={false}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fontSize: 10 }}
                          stroke="hsl(var(--muted-foreground))"
                          tickLine={false}
                          axisLine={false}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "hsl(var(--card))",
                            borderColor: "hsl(var(--border))",
                            borderRadius: "8px",
                            fontSize: "12px",
                            color: "hsl(var(--foreground))",
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="idealRemaining"
                          name="Ideal"
                          stroke="hsl(var(--muted-foreground))"
                          strokeDasharray="4 4"
                          fill="transparent"
                        />
                        <Area
                          type="monotone"
                          dataKey="actualRemaining"
                          name="Remaining"
                          stroke="hsl(var(--foreground))"
                          fill="hsl(var(--foreground))"
                          fillOpacity={0.1}
                          connectNulls={false}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="lg:col-span-6 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold">Sprint Scope</span>
                    <span className="font-mono text-muted-foreground tabular-nums">
                      {activeSprint.taskStats?.remaining || 0} remaining
                    </span>
                  </div>
                  {renderSprintTasks(activeSprint)}
                </div>
              </div>
            </section>
          ) : (
            <section className="rounded-xl border border-dashed bg-card/50 p-6 text-center space-y-2">
              <GitBranch className="h-6 w-6 mx-auto text-muted-foreground" />
              <h2 className="text-sm font-semibold">No active sprint right now</h2>
              <p className="text-xs text-muted-foreground">
                Start one of your planned sprints below or create a new iteration.
              </p>
            </section>
          )}

          {/* Planning & Completed Sprints */}
          <div className="grid gap-6 lg:grid-cols-12 items-start">
            <section className="lg:col-span-7 space-y-3">
              <h2 className="text-sm font-semibold tracking-tight">
                All Sprints ({sprints.length})
              </h2>
              {sprints.length === 0 ? (
                <div className="rounded-xl border bg-card p-6 text-center text-xs text-muted-foreground">
                  No sprints created yet. Click &ldquo;New Sprint&rdquo; to plan
                  your first iteration.
                </div>
              ) : (
                <div className="space-y-3">
                  {sprints.map((sp) => (
                    <div
                      key={sp._id}
                      className="rounded-xl border bg-card p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold">
                              {sp.name}
                            </span>
                            <Badge
                              variant="outline"
                              className={`font-mono text-[10px] ${
                                STATUS_BADGE[sp.status]
                              }`}
                            >
                              {sp.status}
                            </Badge>
                          </div>
                          <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                            {format(new Date(sp.startDate), "MMM d")} –{" "}
                            {format(new Date(sp.endDate), "MMM d, yyyy")} •{" "}
                            {sp.taskStats?.done || 0}/{sp.taskStats?.total || 0}{" "}
                            done
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {sp.status === "PLANNING" && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={updatingStatus || Boolean(activeSprint)}
                              title={
                                activeSprint
                                  ? "Complete the active sprint first"
                                  : "Start sprint"
                              }
                              onClick={() =>
                                updateStatus({
                                  workspaceId,
                                  sprintId: sp._id,
                                  status: "ACTIVE",
                                })
                              }
                              className="h-7 gap-1 text-xs"
                            >
                              <Play className="h-3 w-3" />
                              Start
                            </Button>
                          )}
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-muted-foreground hover:text-destructive"
                            aria-label={`Delete ${sp.name}`}
                            onClick={() =>
                              deleteSprint({ workspaceId, sprintId: sp._id })
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>

                      {sp.goal && (
                        <p className="text-xs text-muted-foreground">
                          {sp.goal}
                        </p>
                      )}

                      {sp.status !== "ACTIVE" && renderSprintTasks(sp)}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Unassigned Backlog */}
            <section className="lg:col-span-5 space-y-3">
              <h2 className="text-sm font-semibold tracking-tight">
                Product Backlog ({backlogTasks.length})
              </h2>
              <div className="rounded-xl border bg-card p-3 space-y-2">
                {backlogTasks.length === 0 ? (
                  <p className="py-6 text-center text-xs text-muted-foreground">
                    Every workspace task is assigned to a sprint.
                  </p>
                ) : (
                  backlogTasks.map((task) => {
                    const targetSprint =
                      activeSprint ||
                      sprints.find((s) => s.status === "PLANNING");
                    return (
                      <div
                        key={task._id}
                        className="flex items-center justify-between gap-2 rounded-lg border bg-background px-3 py-2 text-xs"
                      >
                        <button
                          type="button"
                          onClick={() => openTask(task)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="font-mono text-[10px] text-muted-foreground">
                            {task.taskCode}
                          </div>
                          <div className="font-medium truncate">
                            {task.title}
                          </div>
                        </button>
                        {targetSprint && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 shrink-0 gap-1 text-[11px]"
                            onClick={() =>
                              assignTask({
                                workspaceId,
                                sprintId: targetSprint._id,
                                taskId: task._id,
                                assign: true,
                              })
                            }
                          >
                            Add to {targetSprint.name.split(" ")[0]}
                            <ArrowRight className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          </div>
        </>
      )}
    </main>
  );
};

export default Sprints;
