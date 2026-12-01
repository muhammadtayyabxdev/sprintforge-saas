import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download } from "lucide-react";
import useWorkspaceId from "@/hooks/use-workspace-id";
import { getWorkspaceReportsQueryFn } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { ProjectIcon } from "@/components/workspace/project/project-icon";

const Reports = () => {
  const workspaceId = useWorkspaceId();

  const { data, isLoading } = useQuery({
    queryKey: ["workspace-reports", workspaceId],
    queryFn: () => getWorkspaceReportsQueryFn(workspaceId),
    enabled: Boolean(workspaceId),
    staleTime: 0,
  });

  const reports = data?.reports;
  const overview = reports?.overview;
  const projectBreakdown = reports?.projectBreakdown || [];
  const memberWorkload = reports?.memberWorkload || [];
  const sprintVelocity = reports?.sprintVelocity || [];

  const statusChartData = [
    { name: "Backlog", count: overview?.statusBreakdown?.BACKLOG || 0, fill: "#a1a1aa" },
    { name: "To Do", count: overview?.statusBreakdown?.TODO || 0, fill: "#3b82f6" },
    { name: "In Progress", count: overview?.statusBreakdown?.IN_PROGRESS || 0, fill: "#f59e0b" },
    { name: "In Review", count: overview?.statusBreakdown?.IN_REVIEW || 0, fill: "#6366f1" },
    { name: "Done", count: overview?.statusBreakdown?.DONE || 0, fill: "#10b981" },
  ];

  const handleExportCsv = () => {
    if (!reports) return;
    const rows = [
      ["Section", "Name", "Total/Planned", "Completed", "Rate %"],
      ...projectBreakdown.map((p) => [
        "Project",
        `"${p.name.replace(/"/g, '""')}"`,
        String(p.total),
        String(p.completed),
        String(p.completionRate),
      ]),
      ...sprintVelocity.map((s) => [
        "Sprint",
        `"${s.name.replace(/"/g, '""')}"`,
        String(s.planned),
        String(s.completed),
        String(s.planned > 0 ? Math.round((s.completed / s.planned) * 100) : 0),
      ]),
      ...memberWorkload.map((m) => [
        "Member",
        `"${m.name.replace(/"/g, '""')}"`,
        String(m.assigned),
        String(m.completed),
        String(m.completionRate),
      ]),
    ];

    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `sprintforge-report-${workspaceId}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="flex flex-1 flex-col gap-6 py-4 md:pt-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            Delivery Telemetry
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">
            Reports &amp; Analytics
          </h1>
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={isLoading || !reports}
          onClick={handleExportCsv}
          className="gap-1.5"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      ) : (
        <>
          {/* KPI Summary Strip */}
          <div className="rounded-xl border bg-card grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x">
            <div className="p-4 sm:p-5 space-y-1">
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Total Scope
              </span>
              <div className="text-2xl font-semibold tabular-nums">
                {overview?.totalTasks || 0}
              </div>
              <p className="text-xs text-muted-foreground">
                Tasks across {projectBreakdown.length} projects
              </p>
            </div>
            <div className="p-4 sm:p-5 space-y-1">
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Completed
              </span>
              <div className="text-2xl font-semibold tabular-nums">
                {overview?.completedTasks || 0}
              </div>
              <p className="text-xs text-muted-foreground">
                {overview?.totalTasks
                  ? Math.round(
                      ((overview.completedTasks || 0) / overview.totalTasks) *
                        100
                    )
                  : 0}
                % overall throughput
              </p>
            </div>
            <div className="p-4 sm:p-5 space-y-1">
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                In Progress
              </span>
              <div className="text-2xl font-semibold tabular-nums">
                {overview?.inProgressTasks || 0}
              </div>
              <p className="text-xs text-muted-foreground">
                Active execution load
              </p>
            </div>
            <div className="p-4 sm:p-5 space-y-1">
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Overdue
              </span>
              <div className="text-2xl font-semibold tabular-nums">
                {overview?.overdueTasks || 0}
              </div>
              <p className="text-xs text-muted-foreground">
                Past due before today
              </p>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6 rounded-xl border bg-card p-5 space-y-4">
              <div>
                <h2 className="text-sm font-semibold tracking-tight">
                  Sprint Velocity (Planned vs. Completed)
                </h2>
                <p className="text-xs text-muted-foreground">
                  Completed tasks compared to committed sprint scope
                </p>
              </div>
              <div className="h-64 w-full">
                {sprintVelocity.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                    Create sprints to visualize team velocity.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={sprintVelocity}
                      margin={{ top: 8, right: 12, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        className="stroke-border"
                      />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 10 }}
                        stroke="hsl(var(--muted-foreground))"
                        tickFormatter={(val: string) =>
                          val.length > 14 ? `${val.slice(0, 14)}…` : val
                        }
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 10 }}
                        stroke="hsl(var(--muted-foreground))"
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
                      <Bar
                        dataKey="planned"
                        name="Planned"
                        fill="hsl(var(--muted-foreground))"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="completed"
                        name="Completed"
                        fill="#10b981"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="lg:col-span-6 rounded-xl border bg-card p-5 space-y-4">
              <div>
                <h2 className="text-sm font-semibold tracking-tight">
                  Workflow Stage Distribution
                </h2>
                <p className="text-xs text-muted-foreground">
                  Current tasks across Kanban workflow columns
                </p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={statusChartData}
                    margin={{ top: 8, right: 12, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      className="stroke-border"
                    />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 10 }}
                      stroke="hsl(var(--muted-foreground))"
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 10 }}
                      stroke="hsl(var(--muted-foreground))"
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
                    <Bar dataKey="count" name="Tasks" radius={[4, 4, 0, 0]}>
                      {statusChartData.map((entry) => (
                        <Cell key={entry.name} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Project Health & Team Workload */}
          <div className="grid gap-6 lg:grid-cols-12 items-start">
            <section className="lg:col-span-6 rounded-xl border bg-card p-5 space-y-4">
              <h2 className="text-sm font-semibold tracking-tight">
                Project Completion Breakdown
              </h2>
              {projectBreakdown.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No projects available yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {projectBreakdown.map((proj) => (
                    <div
                      key={proj.projectId}
                      className="rounded-lg border bg-background p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 font-medium">
                          <ProjectIcon value={proj.emoji} size="xs" />
                          <span>{proj.name}</span>
                        </div>
                        <span className="font-mono text-muted-foreground tabular-nums">
                          {proj.completed}/{proj.total} ({proj.completionRate}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full bg-emerald-500 transition-all"
                          style={{ width: `${proj.completionRate}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="lg:col-span-6 rounded-xl border bg-card p-5 space-y-4">
              <h2 className="text-sm font-semibold tracking-tight">
                Team Workload &amp; Throughput
              </h2>
              {memberWorkload.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No team members found.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                        <th className="pb-2 font-medium">Member</th>
                        <th className="pb-2 font-medium">Role</th>
                        <th className="pb-2 text-right font-medium">Assigned</th>
                        <th className="pb-2 text-right font-medium">Done</th>
                        <th className="pb-2 text-right font-medium">Rate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {memberWorkload.map((member) => (
                        <tr key={member.userId}>
                          <td className="py-2.5 pr-3">
                            <div className="font-medium">{member.name}</div>
                            <div className="text-[11px] text-muted-foreground">
                              {member.email}
                            </div>
                          </td>
                          <td className="py-2.5 pr-3">
                            <Badge
                              variant="secondary"
                              className="font-mono text-[10px]"
                            >
                              {member.role}
                            </Badge>
                          </td>
                          <td className="py-2.5 text-right font-mono tabular-nums">
                            {member.assigned}
                          </td>
                          <td className="py-2.5 text-right font-mono tabular-nums">
                            {member.completed}
                          </td>
                          <td className="py-2.5 text-right font-mono tabular-nums">
                            {member.completionRate}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </main>
  );
};

export default Reports;
