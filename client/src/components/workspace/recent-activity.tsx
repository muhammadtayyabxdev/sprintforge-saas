import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { Activity, Loader } from "lucide-react";
import useWorkspaceId from "@/hooks/use-workspace-id";
import { getWorkspaceActivityQueryFn } from "@/lib/api";

const RecentActivity = () => {
  const workspaceId = useWorkspaceId();

  const { data, isPending } = useQuery({
    queryKey: ["workspace-activity", workspaceId],
    queryFn: () => getWorkspaceActivityQueryFn(workspaceId),
    enabled: !!workspaceId,
    staleTime: 0,
  });

  const activities = data?.activities || [];

  return (
    <div className="rounded-xl border bg-card p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold tracking-tight">
            Audit Timeline
          </h3>
          <p className="text-xs text-muted-foreground">
            Live workspace mutations
          </p>
        </div>
        <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
          {activities.length} events
        </span>
      </div>

      {isPending ? (
        <div className="flex items-center justify-center py-8">
          <Loader className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : activities.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-6 text-center text-xs text-muted-foreground">
          <Activity className="h-6 w-6 mb-1.5 opacity-50" />
          <p>No workspace activity recorded yet.</p>
        </div>
      ) : (
        <div className="relative border-l ml-2 pl-4 space-y-4 max-h-[300px] overflow-y-auto scrollbar pr-1">
          {activities.slice(0, 12).map((item) => {
            const actorName = item.actor?.name || "Member";
            return (
              <div key={item._id} className="relative">
                <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full border border-background bg-foreground/60" />
                <div className="space-y-0.5">
                  <p className="text-xs leading-relaxed">
                    <span className="font-medium text-foreground">
                      {actorName}
                    </span>{" "}
                    <span className="text-muted-foreground">
                      {item.summary}
                    </span>
                  </p>
                  <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    <span className="font-mono uppercase tracking-wider">
                      {item.entityType}
                    </span>
                    <span>·</span>
                    <span className="tabular-nums">
                      {formatDistanceToNow(new Date(item.createdAt), {
                        addSuffix: true,
                      })}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default RecentActivity;
