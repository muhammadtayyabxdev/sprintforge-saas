import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import useGetWorkspaceMembers from "@/hooks/api/use-get-workspace-members";
import useWorkspaceId from "@/hooks/use-workspace-id";
import { getAvatarColor, getAvatarFallbackText } from "@/lib/helper";
import { Loader } from "lucide-react";
import { Link } from "react-router-dom";

const RecentMembers = () => {
  const workspaceId = useWorkspaceId();
  const { data, isPending } = useGetWorkspaceMembers(workspaceId);

  const members = data?.members || [];

  return (
    <div className="rounded-xl border bg-card p-4 sm:p-5 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold tracking-tight">Team</h3>
          <p className="text-xs text-muted-foreground">
            {members.length} active {members.length === 1 ? "member" : "members"}
          </p>
        </div>
        <Link
          to={`/workspace/${workspaceId}/members`}
          className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-4"
        >
          Manage
        </Link>
      </div>

      {isPending ? (
        <div className="flex items-center justify-center py-6">
          <Loader className="w-5 h-5 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <ul role="list" className="divide-y">
          {members.slice(0, 6).map((member) => {
            const name = member?.userId?.name || "Member";
            const initials = getAvatarFallbackText(name);
            const avatarColor = getAvatarColor(name);
            return (
              <li
                key={member._id}
                className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-0"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar className="h-7 w-7 shrink-0">
                    <AvatarImage
                      src={member.userId?.profilePicture || ""}
                      alt={name}
                    />
                    <AvatarFallback className={`text-[10px] ${avatarColor}`}>
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-foreground truncate">
                      {name}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {member.userId?.email}
                    </p>
                  </div>
                </div>

                <span className="font-mono text-[10px] uppercase tracking-wider rounded border bg-muted/40 px-1.5 py-0.5 text-muted-foreground shrink-0">
                  {member.role?.name}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default RecentMembers;
