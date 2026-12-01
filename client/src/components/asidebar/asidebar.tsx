import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronsUpDown,
  Loader,
  LogOut,
  Moon,
  Settings,
  Sun,
} from "lucide-react";
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarRail,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import Logo from "@/components/logo";
import LogoutDialog from "./logout-dialog";
import { WorkspaceSwitcher } from "./workspace-switcher";
import { NavMain } from "./nav-main";
import { NavProjects } from "./nav-projects";
import useWorkspaceId from "@/hooks/use-workspace-id";
import { useAuthContext } from "@/context/auth-provider";
import { useTheme } from "@/context/theme-provider";
import { Permissions } from "@/constant";

const Asidebar = () => {
  const { isLoading, user, workspace, hasPermission } = useAuthContext();
  const { open, isMobile } = useSidebar();
  const { resolvedTheme, setTheme } = useTheme();
  const workspaceId = useWorkspaceId();

  const [isLogoutOpen, setIsLogoutOpen] = useState(false);

  const canManageSettings = hasPermission(
    Permissions.MANAGE_WORKSPACE_SETTINGS
  );

  const currentMember = workspace?.members?.find(
    (member) => member.userId === user?._id
  );
  const roleName = currentMember?.role?.name;
  const userInitials = `${user?.name?.split(" ")?.[0]?.charAt(0) ?? ""}${
    user?.name?.split(" ")?.[1]?.charAt(0) ?? ""
  }`;

  return (
    <>
      <Sidebar collapsible="icon">
        <SidebarHeader className="gap-0 p-0">
          <div className="flex h-12 items-center gap-2.5 border-b border-sidebar-border px-3 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
            <Logo url={`/workspace/${workspaceId}`} />
            {(open || isMobile) && (
              <Link
                to={`/workspace/${workspaceId}`}
                className="flex items-center gap-2 font-semibold tracking-tight text-[15px] truncate"
              >
                SprintForge
              </Link>
            )}
          </div>

          <div className="border-b border-sidebar-border p-2">
            <WorkspaceSwitcher />
          </div>
        </SidebarHeader>

        <SidebarContent className="scrollbar gap-0">
          <NavMain />
          <SidebarSeparator className="mx-2 my-1" />
          <NavProjects />
        </SidebarContent>

        <SidebarFooter className="border-t border-sidebar-border p-2">
          <SidebarMenu>
            <SidebarMenuItem>
              {isLoading ? (
                <div className="flex h-10 items-center justify-center">
                  <Loader className="size-4 animate-spin text-muted-foreground" />
                </div>
              ) : (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <SidebarMenuButton
                      size="lg"
                      tooltip={user?.name || "Account"}
                      className="hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                    >
                      <Avatar className="h-8 w-8 shrink-0 rounded-full">
                        <AvatarImage src={user?.profilePicture || ""} />
                        <AvatarFallback className="rounded-full border border-border bg-muted text-xs font-medium text-foreground">
                          {userInitials}
                        </AvatarFallback>
                      </Avatar>
                      <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
                        <span className="truncate font-semibold text-[13px]">
                          {user?.name}
                        </span>
                        <span className="truncate text-[11px] text-muted-foreground">
                          {user?.email}
                        </span>
                      </div>
                      <ChevronsUpDown className="ml-auto size-4 shrink-0 text-muted-foreground group-data-[collapsible=icon]:hidden" />
                    </SidebarMenuButton>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
                    side={isMobile ? "bottom" : "right"}
                    align="end"
                    sideOffset={6}
                  >
                    <DropdownMenuLabel className="p-0 font-normal">
                      <div className="flex items-center gap-2.5 px-2 py-1.5 text-left text-sm">
                        <Avatar className="h-8 w-8 shrink-0 rounded-full">
                          <AvatarImage src={user?.profilePicture || ""} />
                          <AvatarFallback className="rounded-full border border-border bg-muted text-xs font-medium text-foreground">
                            {userInitials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="grid flex-1 text-left leading-tight">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-semibold text-xs">
                              {user?.name}
                            </span>
                            {roleName && (
                              <Badge
                                variant="secondary"
                                className="h-4 px-1.5 font-mono text-[9px] uppercase"
                              >
                                {roleName}
                              </Badge>
                            )}
                          </div>
                          <span className="truncate text-[11px] text-muted-foreground">
                            {user?.email}
                          </span>
                        </div>
                      </div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuGroup>
                      <DropdownMenuItem
                        className="cursor-pointer"
                        onClick={() =>
                          setTheme(resolvedTheme === "dark" ? "light" : "dark")
                        }
                      >
                        {resolvedTheme === "dark" ? (
                          <Sun className="size-4 text-muted-foreground" />
                        ) : (
                          <Moon className="size-4 text-muted-foreground" />
                        )}
                        <span>
                          {resolvedTheme === "dark"
                            ? "Light appearance"
                            : "Dark appearance"}
                        </span>
                      </DropdownMenuItem>
                      {canManageSettings && workspaceId && (
                        <DropdownMenuItem asChild className="cursor-pointer">
                          <Link to={`/workspace/${workspaceId}/settings`}>
                            <Settings className="size-4 text-muted-foreground" />
                            <span>Workspace settings</span>
                          </Link>
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => setIsLogoutOpen(true)}
                      className="cursor-pointer text-destructive focus:text-destructive"
                    >
                      <LogOut className="size-4" />
                      <span>Log out</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>

      <LogoutDialog isOpen={isLogoutOpen} setIsOpen={setIsLogoutOpen} />
    </>
  );
};

export default Asidebar;
