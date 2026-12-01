import { Bell, CheckCheck, Loader } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  getNotificationsQueryFn,
  markAllNotificationsReadMutationFn,
  markNotificationReadMutationFn,
} from "@/lib/api";

const NotificationsPopover = () => {
  const queryClient = useQueryClient();

  const { data, isPending } = useQuery({
    queryKey: ["notifications"],
    queryFn: getNotificationsQueryFn,
    staleTime: 0,
  });

  const { mutate: markRead } = useMutation({
    mutationFn: markNotificationReadMutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const { mutate: markAllRead, isPending: markingAll } = useMutation({
    mutationFn: markAllNotificationsReadMutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const notifications = data?.notifications || [];
  const unreadCount = data?.unreadCount || 0;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative h-8 w-8"
          aria-label="Notifications"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 font-mono text-[10px] font-semibold text-white">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold">Notifications</span>
            {unreadCount > 0 && (
              <span className="font-mono text-[10px] rounded bg-muted px-1.5 py-0.5 text-muted-foreground">
                {unreadCount} new
              </span>
            )}
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              disabled={markingAll}
              onClick={() => markAllRead()}
              className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
            </button>
          )}
        </div>

        <div className="max-h-80 overflow-y-auto scrollbar divide-y">
          {isPending ? (
            <div className="flex justify-center py-6">
              <Loader className="h-4 w-4 animate-spin text-muted-foreground" />
            </div>
          ) : notifications.length === 0 ? (
            <div className="px-4 py-7 text-center space-y-1">
              <p className="text-xs font-medium text-foreground">
                You&apos;re all caught up.
              </p>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Teammate assignments, comments, status moves, and sprint updates
                appear here in real time.
              </p>
            </div>
          ) : (
            notifications.map((item) => (
              <button
                key={item._id}
                type="button"
                onClick={() => !item.isRead && markRead(item._id)}
                className={`w-full text-left px-3.5 py-2.5 transition-colors hover:bg-muted/50 ${
                  !item.isRead ? "bg-muted/30" : ""
                }`}
              >
                <div className="flex items-start gap-2">
                  <span
                    className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                      !item.isRead ? "bg-blue-500" : "bg-transparent"
                    }`}
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-xs font-medium text-foreground truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-muted-foreground line-clamp-2">
                      {item.message}
                    </p>
                    <p className="text-[10px] text-muted-foreground tabular-nums">
                      {formatDistanceToNow(new Date(item.createdAt), {
                        addSuffix: true,
                      })}
                    </p>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default NotificationsPopover;
