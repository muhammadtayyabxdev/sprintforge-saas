import { SidebarTrigger } from "@/components/ui/sidebar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "./ui/separator";
import { Button } from "./ui/button";
import { Link, useLocation } from "react-router-dom";
import useWorkspaceId from "@/hooks/use-workspace-id";
import { Moon, Search, Sun } from "lucide-react";
import { useTheme } from "@/context/theme-provider";
import NotificationsPopover from "./notifications-popover";

const Header = ({
  isLiveConnected = false,
  onOpenPalette,
}: {
  isLiveConnected?: boolean;
  onOpenPalette?: () => void;
}) => {
  const location = useLocation();
  const workspaceId = useWorkspaceId();
  const { resolvedTheme, setTheme } = useTheme();

  const pathname = location.pathname;

  const getPageLabel = (path: string) => {
    if (path.includes("/project/")) return "Project";
    if (path.includes("/sprints")) return "Sprints";
    if (path.includes("/reports")) return "Reports";
    if (path.includes("/settings")) return "Settings";
    if (path.includes("/tasks")) return "Tasks";
    if (path.includes("/members")) return "Members";
    return null;
  };

  const pageHeading = getPageLabel(pathname);

  return (
    <header className="flex sticky top-0 z-40 bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/70 h-12 shrink-0 items-center border-b">
      <div className="flex flex-1 items-center justify-between gap-2 px-3 lg:px-6">
        <div className="flex items-center gap-2">
          <SidebarTrigger />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem className="hidden md:block text-[13.5px]">
                {pageHeading ? (
                  <BreadcrumbLink asChild>
                    <Link to={`/workspace/${workspaceId}`}>Overview</Link>
                  </BreadcrumbLink>
                ) : (
                  <BreadcrumbPage className="line-clamp-1 font-medium">
                    Overview
                  </BreadcrumbPage>
                )}
              </BreadcrumbItem>

              {pageHeading && (
                <>
                  <BreadcrumbSeparator className="hidden md:block" />
                  <BreadcrumbItem className="text-[13.5px]">
                    <BreadcrumbPage className="line-clamp-1 font-medium">
                      {pageHeading}
                    </BreadcrumbPage>
                  </BreadcrumbItem>
                </>
              )}
            </BreadcrumbList>
          </Breadcrumb>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {onOpenPalette && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onOpenPalette}
              className="hidden sm:flex h-8 w-44 justify-between px-2.5 text-xs font-normal text-muted-foreground"
            >
              <span className="flex items-center gap-1.5">
                <Search className="h-3.5 w-3.5" />
                Search...
              </span>
              <kbd className="pointer-events-none rounded border bg-muted px-1.5 font-mono text-[10px]">
                Ctrl K
              </kbd>
            </Button>
          )}

          <div
            title={
              isLiveConnected
                ? "Real-time workspace sync active"
                : "Reconnecting real-time sync"
            }
            className="hidden md:flex items-center gap-1.5 rounded-md border bg-card px-2 py-1 font-mono text-[11px] text-muted-foreground"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isLiveConnected
                  ? "bg-emerald-500 animate-pulse"
                  : "bg-zinc-400"
              }`}
            />
            <span>{isLiveConnected ? "LIVE" : "SYNC"}</span>
          </div>

          <NotificationsPopover />

          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            aria-label="Toggle theme"
            onClick={() =>
              setTheme(resolvedTheme === "dark" ? "light" : "dark")
            }
          >
            {resolvedTheme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
    </header>
  );
};

export default Header;
