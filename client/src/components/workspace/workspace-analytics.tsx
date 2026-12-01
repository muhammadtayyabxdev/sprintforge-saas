import useWorkspaceId from "@/hooks/use-workspace-id";
import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getWorkspaceAnalyticsQueryFn } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";

const STATUS_META = [
  { key: "BACKLOG", label: "Backlog", short: "Back", dot: "bg-zinc-400", hex: "#a1a1aa" },
  { key: "TODO", label: "To Do", short: "To Do", dot: "bg-blue-500", hex: "#3b82f6" },
  { key: "IN_PROGRESS", label: "In Progress", short: "Prog", dot: "bg-amber-500", hex: "#f59e0b" },
  { key: "IN_REVIEW", label: "In Review", short: "Rev", dot: "bg-indigo-500", hex: "#6366f1" },
  { key: "DONE", label: "Done", short: "Done", dot: "bg-emerald-500", hex: "#10b981" },
];

const PRIORITY_META = [
  { key: "URGENT", label: "Urgent", dot: "bg-rose-500" },
  { key: "HIGH", label: "High", dot: "bg-amber-500" },
  { key: "MEDIUM", label: "Medium", dot: "bg-blue-500" },
  { key: "LOW", label: "Low", dot: "bg-zinc-400" },
];

const WorkspaceAnalytics = () => {
  const workspaceId = useWorkspaceId();

  const { data, isPending } = useQuery({
    queryKey: ["workspace-analytics", workspaceId],
    queryFn: () => getWorkspaceAnalyticsQueryFn(workspaceId),
    staleTime: 0,
    enabled: !!workspaceId,
  });

  const analytics = data?.analytics;
  const totalTasks = analytics?.totalTasks || 0;
  const inProgressTasks = analytics?.inProgressTasks || 0;
  const overdueTasks = analytics?.overdueTasks || 0;
  const completedTasks = analytics?.completedTasks || 0;
  const completionRate =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const metrics = [
    {
      label: "Total Tasks",
      value: totalTasks,
      sub: "Across all active projects",
      dot: "bg-zinc-400",
    },
    {
      label: "In Progress",
      value: inProgressTasks,
      sub: "Active sprint execution",
      dot: "bg-amber-500",
    },
    {
      label: "Overdue",
      value: overdueTasks,
      sub: overdueTasks > 0 ? "Requires immediate triage" : "Zero blockers",
      dot: overdueTasks > 0 ? "bg-rose-500" : "bg-emerald-500",
    },
    {
      label: "Completed",
      value: completedTasks,
      sub: `${completionRate}% completion rate`,
      dot: "bg-emerald-500",
    },
  ];

  return (
    <div className="rounded-xl border bg-card grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x">
      {metrics.map((item) => (
        <div key={item.label} className="p-4 sm:p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              {item.label}
            </span>
            <span className={`h-2 w-2 rounded-full ${item.dot}`} />
          </div>
          {isPending ? (
            <Skeleton className="h-8 w-16" />
          ) : (
            <div className="text-2xl sm:text-3xl font-semibold tracking-tight tabular-nums">
              {item.value}
            </div>
          )}
          <p className="text-xs text-muted-foreground truncate">{item.sub}</p>
        </div>
      ))}
    </div>
  );
};

export const SprintHealthCard = () => {
  const workspaceId = useWorkspaceId();

  const { data, isPending } = useQuery({
    queryKey: ["workspace-analytics", workspaceId],
    queryFn: () => getWorkspaceAnalyticsQueryFn(workspaceId),
    staleTime: 0,
    enabled: !!workspaceId,
  });

  const analytics = data?.analytics;
  const totalTasks = analytics?.totalTasks || 0;
  const completedTasks = analytics?.completedTasks || 0;
  const completionRate =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <div className="rounded-xl border bg-card p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold tracking-tight">
            Sprint Health
          </h3>
          <p className="text-xs text-muted-foreground">
            Workflow stage &amp; priority mix
          </p>
        </div>
        <span className="font-mono text-sm font-semibold tabular-nums">
          {isPending ? "--" : `${completionRate}%`}
        </span>
      </div>

      {isPending ? (
        <Skeleton className="h-36 w-full rounded-lg" />
      ) : (
        <div className="h-36 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={STATUS_META.map((item) => ({
                name: item.short,
                fullName: item.label,
                count: analytics?.statusBreakdown?.[item.key] || 0,
                fill: item.hex,
              }))}
              margin={{ top: 6, right: 4, left: -28, bottom: 0 }}
            >
              <XAxis
                dataKey="name"
                tick={{ fontSize: 10 }}
                stroke="hsl(var(--muted-foreground))"
                tickLine={false}
                axisLine={false}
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
                formatter={(value) => [value, "Tasks"]}
              />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {STATUS_META.map((entry) => (
                  <Cell key={entry.key} fill={entry.hex} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="space-y-1.5 pt-1">
        {STATUS_META.map((item) => {
          const count = analytics?.statusBreakdown?.[item.key] || 0;
          return (
            <div
              key={item.key}
              className="flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-2 text-muted-foreground">
                <span className={`h-2 w-2 rounded-full ${item.dot}`} />
                <span>{item.label}</span>
              </div>
              <span className="font-mono font-medium tabular-nums text-foreground">
                {count}
              </span>
            </div>
          );
        })}
      </div>

      <div className="border-t pt-3 grid grid-cols-2 gap-2">
        {PRIORITY_META.map((item) => {
          const count = analytics?.priorityBreakdown?.[item.key] || 0;
          return (
            <div
              key={item.key}
              className="flex items-center justify-between rounded-md border bg-muted/30 px-2.5 py-1.5 text-xs"
            >
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <span className={`h-1.5 w-1.5 rounded-full ${item.dot}`} />
                {item.label}
              </span>
              <span className="font-mono font-medium tabular-nums">
                {count}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default WorkspaceAnalytics;
