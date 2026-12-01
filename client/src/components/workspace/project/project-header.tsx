import { useParams } from "react-router-dom";
import CreateTaskDialog from "../task/create-task-dialog";
import EditProjectDialog from "./edit-project-dialog";
import useWorkspaceId from "@/hooks/use-workspace-id";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getProjectByIdQueryFn } from "@/lib/api";
import PermissionsGuard from "@/components/resuable/permission-guard";
import { Permissions } from "@/constant";
import { ProjectIcon } from "./project-icon";

const ProjectHeader = () => {
  const param = useParams();
  const projectId = param.projectId as string;

  const workspaceId = useWorkspaceId();

  const { data, isPending, isError } = useQuery({
    queryKey: ["singleProject", projectId],
    queryFn: () =>
      getProjectByIdQueryFn({
        workspaceId,
        projectId,
      }),
    staleTime: Infinity,
    enabled: !!projectId,
    placeholderData: keepPreviousData,
  });

  const project = data?.project;
  const projectName = project?.name || "Untitled project";

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        {isPending ? (
          <span className="text-sm text-muted-foreground">Loading project...</span>
        ) : isError ? (
          <span className="text-sm text-destructive">Failed to load project</span>
        ) : (
          <>
            <ProjectIcon value={project?.emoji} size="md" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-semibold tracking-tight truncate">
                  {projectName}
                </h2>
                <PermissionsGuard requiredPermission={Permissions.EDIT_PROJECT}>
                  <EditProjectDialog project={project} />
                </PermissionsGuard>
              </div>
              {project?.description && (
                <p className="text-xs text-muted-foreground truncate max-w-xl">
                  {project.description}
                </p>
              )}
            </div>
          </>
        )}
      </div>
      <CreateTaskDialog projectId={projectId} />
    </div>
  );
};

export default ProjectHeader;
