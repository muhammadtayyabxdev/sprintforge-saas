import { Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import useCreateProjectDialog from "@/hooks/use-create-project-dialog";
import WorkspaceAnalytics, {
  SprintHealthCard,
} from "@/components/workspace/workspace-analytics";
import RecentProjects from "@/components/workspace/project/recent-projects";
import RecentTasks from "@/components/workspace/task/recent-tasks";
import RecentMembers from "@/components/workspace/member/recent-members";
import RecentActivity from "@/components/workspace/recent-activity";
import CreateTaskDialog from "@/components/workspace/task/create-task-dialog";
import useWorkspaceId from "@/hooks/use-workspace-id";

const WorkspaceDashboard = () => {
  const { onOpen } = useCreateProjectDialog();
  const workspaceId = useWorkspaceId();

  return (
    <main className="flex flex-1 flex-col gap-6 py-4 md:pt-3">
      {/* Executive Command Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            Operations Overview
          </p>
          <h2 className="text-2xl font-semibold tracking-tight">
            Workspace Dashboard
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <CreateTaskDialog />
          <Button variant="outline" onClick={onOpen}>
            <Plus className="h-4 w-4" />
            New Project
          </Button>
        </div>
      </div>

      {/* Unified Hairline KPI Strip */}
      <WorkspaceAnalytics />

      {/* 12-Column Bento Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-6">
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold tracking-tight">
                Active Projects
              </h3>
              <button
                type="button"
                onClick={onOpen}
                className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-4"
              >
                New project
              </button>
            </div>
            <RecentProjects />
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold tracking-tight">
                Recent Tasks
              </h3>
              <Link
                to={`/workspace/${workspaceId}/tasks`}
                className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-4"
              >
                Open board &amp; table
              </Link>
            </div>
            <RecentTasks />
          </section>
        </div>

        <div className="xl:col-span-4 space-y-6">
          <SprintHealthCard />
          <RecentActivity />
          <RecentMembers />
        </div>
      </div>
    </main>
  );
};

export default WorkspaceDashboard;
