import { ChevronDown, Loader, UserMinus } from "lucide-react";
import { useState } from "react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { getAvatarColor, getAvatarFallbackText } from "@/lib/helper";
import { useAuthContext } from "@/context/auth-provider";
import useWorkspaceId from "@/hooks/use-workspace-id";
import useGetWorkspaceMembers from "@/hooks/api/use-get-workspace-members";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  changeWorkspaceMemberRoleMutationFn,
  removeWorkspaceMemberMutationFn,
} from "@/lib/api";
import { toast } from "@/hooks/use-toast";
import { Permissions } from "@/constant";
import { ConfirmDialog } from "@/components/resuable/confirm-dialog";

const AllMembers = () => {
  const { user, hasPermission } = useAuthContext();

  const canChangeMemberRole = hasPermission(Permissions.CHANGE_MEMBER_ROLE);
  const canRemoveMember = hasPermission(Permissions.REMOVE_MEMBER);

  const queryClient = useQueryClient();
  const workspaceId = useWorkspaceId();

  const { data, isPending } = useGetWorkspaceMembers(workspaceId);
  const members = data?.members || [];
  const roles = data?.roles || [];

  const [memberToRemove, setMemberToRemove] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const { mutate, isPending: isLoading } = useMutation({
    mutationFn: changeWorkspaceMemberRoleMutationFn,
  });

  const { mutate: removeMember, isPending: isRemoving } = useMutation({
    mutationFn: removeWorkspaceMemberMutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["members", workspaceId] });
      queryClient.invalidateQueries({
        queryKey: ["workspace-activity", workspaceId],
      });
      toast({
        title: "Member removed",
        description: "Workspace access has been revoked.",
        variant: "success",
      });
      setMemberToRemove(null);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSelect = (roleId: string, memberId: string) => {
    if (!roleId || !memberId) return;
    mutate(
      {
        workspaceId,
        data: { roleId, memberId },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: ["members", workspaceId],
          });
          toast({
            title: "Role updated",
            description: "Member permissions updated successfully.",
            variant: "success",
          });
        },
        onError: (error) => {
          toast({
            title: "Error",
            description: error.message,
            variant: "destructive",
          });
        },
      }
    );
  };

  return (
    <>
      <div className="grid gap-4 pt-2">
        {isPending ? (
          <Loader className="w-6 h-6 animate-spin place-self-center flex text-muted-foreground" />
        ) : null}

        {members?.map((member) => {
          const name = member.userId?.name || "Member";
          const initials = getAvatarFallbackText(name);
          const avatarColor = getAvatarColor(name);
          const isSelf = member.userId._id === user?._id;
          const isOwner = member.role.name === "OWNER";

          return (
            <div
              key={member._id}
              className="flex items-center justify-between gap-4 rounded-lg border bg-card px-3.5 py-2.5"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarImage
                    src={member.userId?.profilePicture || ""}
                    alt={name}
                  />
                  <AvatarFallback className={avatarColor}>
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="text-sm font-medium leading-none truncate">
                    {name}
                  </p>
                  <p className="text-xs text-muted-foreground truncate mt-1">
                    {member.userId.email}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      className="min-w-24 capitalize disabled:opacity-80 disabled:pointer-events-none"
                      disabled={
                        isLoading || !canChangeMemberRole || isSelf || isOwner
                      }
                    >
                      {member.role.name?.toLowerCase()}{" "}
                      {canChangeMemberRole && !isSelf && !isOwner && (
                        <ChevronDown className="text-muted-foreground" />
                      )}
                    </Button>
                  </PopoverTrigger>
                  {canChangeMemberRole && !isSelf && !isOwner && (
                    <PopoverContent className="p-0" align="end">
                      <Command>
                        <CommandInput
                          placeholder="Select new role..."
                          disabled={isLoading}
                          className="disabled:pointer-events-none"
                        />
                        <CommandList>
                          {isLoading ? (
                            <Loader className="w-6 h-6 animate-spin place-self-center flex my-4" />
                          ) : (
                            <>
                              <CommandEmpty>No roles found.</CommandEmpty>
                              <CommandGroup>
                                {roles?.map(
                                  (role) =>
                                    role.name !== "OWNER" && (
                                      <CommandItem
                                        key={role._id}
                                        disabled={isLoading}
                                        className="disabled:pointer-events-none gap-1 mb-1 flex flex-col items-start px-4 py-2 cursor-pointer"
                                        onSelect={() => {
                                          handleSelect(
                                            role._id,
                                            member.userId._id
                                          );
                                        }}
                                      >
                                        <p className="capitalize font-medium">
                                          {role.name?.toLowerCase()}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                          {role.name === "ADMIN" &&
                                            "Can manage projects, tasks, and workspace settings."}
                                          {role.name === "MEMBER" &&
                                            "Can view projects and create or edit assigned tasks."}
                                        </p>
                                      </CommandItem>
                                    )
                                )}
                              </CommandGroup>
                            </>
                          )}
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  )}
                </Popover>

                {canRemoveMember && !isSelf && !isOwner && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    aria-label={`Remove ${name}`}
                    onClick={() =>
                      setMemberToRemove({
                        id: member.userId._id,
                        name,
                      })
                    }
                  >
                    <UserMinus className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <ConfirmDialog
        isOpen={Boolean(memberToRemove)}
        isLoading={isRemoving}
        onClose={() => setMemberToRemove(null)}
        onConfirm={() => {
          if (memberToRemove) {
            removeMember({ workspaceId, memberId: memberToRemove.id });
          }
        }}
        title="Remove Workspace Member"
        description={`Are you sure you want to remove ${
          memberToRemove?.name || "this member"
        } from the workspace?`}
        confirmText="Remove"
        cancelText="Cancel"
      />
    </>
  );
};

export default AllMembers;
