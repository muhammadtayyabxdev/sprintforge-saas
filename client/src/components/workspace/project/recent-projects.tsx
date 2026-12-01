import { Link } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import useWorkspaceId from "@/hooks/use-workspace-id";
import useGetProjectsInWorkspaceQuery from "@/hooks/api/use-get-projects";
import { ArrowUpRight, FolderKanban, Loader, Plus } from "lucide-react";
import { getAvatarColor, getAvatarFallbackText } from "@/lib/helper";
import { format } from "date-fns";
import { ProjectIcon } from "./project-icon";
import useCreateProjectDialog from "@/hooks/use-create-project-dialog";
import { Button } from "@/components/ui/button";

const RecentProjects = () => {
  const workspaceId = useWorkspaceId();
  const { onOpen } = useCreateProjectDialog();

  const { data, isPending } = useGetProjectsInWorkspaceQuery({
    workspaceId,
    pageNumber: 1,
    pageSize: 6,
  });

  const projects = data?.projects || [];

  if (isPending) {
    return (
      <div className="flex items-center justify-center py-10 rounded-xl border bg-card">
        <Loader className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (projects.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-card/50 py-10 px-4 text-center">
        <FolderKanban className="h-7 w-7 text-muted-foreground mb-2" />
        <p className="text-sm font-medium">No active projects</p>
        <p className="text-xs text-muted-foreground mt-1 mb-3">
          Create a project stream to organize tasks and sprint boards.
        </p>
        <Button size="sm" variant="outline" onClick={onOpen}>
          <Plus className="h-3.5 w-3.5" />
          New Project
        </Button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {projects.map((project) => {
        const name = project.createdBy?.name || "Member";
        const initials = getAvatarFallbackText(name);
        const avatarColor = getAvatarColor(name);

        return (
          <Link
            key={project._id}
            to={`/workspace/${workspaceId}/project/${project._id}`}
            className="group flex flex-col justify-between rounded-xl border bg-card p-4 transition-colors hover:border-foreground/25"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <ProjectIcon value={project.emoji} size="sm" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold tracking-tight truncate group-hover:underline underline-offset-4">
                    {project.name}
                  </p>
                  <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                    {project.description || "Active workspace project"}
                  </p>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
            </div>

            <div className="flex items-center justify-between border-t mt-4 pt-3 text-xs text-muted-foreground">
              <span className="tabular-nums">
                {project.createdAt
                  ? format(new Date(project.createdAt), "MMM d, yyyy")
                  : "—"}
              </span>
              <div className="flex items-center gap-1.5">
                <span className="truncate max-w-[100px]">{name}</span>
                <Avatar className="h-5 w-5">
                  <AvatarImage
                    src={project.createdBy?.profilePicture || ""}
                    alt={name}
                  />
                  <AvatarFallback className={`text-[9px] ${avatarColor}`}>
                    {initials}
                  </AvatarFallback>
                </Avatar>
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
};

export default RecentProjects;
