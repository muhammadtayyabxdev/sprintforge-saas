import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuthContext } from "@/context/auth-provider";
import { toast } from "@/hooks/use-toast";
import { CheckIcon, CopyIcon, Loader, RefreshCw } from "lucide-react";
import { BASE_ROUTE } from "@/routes/common/routePaths";
import PermissionsGuard from "@/components/resuable/permission-guard";
import { Permissions } from "@/constant";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { resetWorkspaceInviteCodeMutationFn } from "@/lib/api";
import useWorkspaceId from "@/hooks/use-workspace-id";

const InviteMember = () => {
  const { workspace, workspaceLoading } = useAuthContext();
  const workspaceId = useWorkspaceId();
  const queryClient = useQueryClient();
  const [copied, setCopied] = useState(false);

  const { mutate: resetInvite, isPending: isResetting } = useMutation({
    mutationFn: resetWorkspaceInviteCodeMutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["authUser"] });
      toast({
        title: "Invite link rotated",
        description: "Previous invite URL has been invalidated.",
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
  });

  const inviteUrl = workspace
    ? `${window.location.origin}${BASE_ROUTE.INVITE_URL.replace(
        ":inviteCode",
        workspace.inviteCode
      )}`
    : "";

  const handleCopy = () => {
    if (inviteUrl) {
      navigator.clipboard.writeText(inviteUrl).then(() => {
        setCopied(true);
        toast({
          title: "Copied",
          description: "Invite URL copied to clipboard.",
          variant: "success",
        });
        setTimeout(() => setCopied(false), 2000);
      });
    }
  };

  return (
    <div className="flex flex-col pt-0.5 px-0">
      <h5 className="text-base font-semibold tracking-tight mb-1">
        Workspace Invite Link
      </h5>
      <p className="text-sm text-muted-foreground leading-relaxed">
        Share this URL to onboard team members. Admins and Owners can rotate the
        invite token at any time to revoke prior links.
      </p>

      <PermissionsGuard showMessage requiredPermission={Permissions.ADD_MEMBER}>
        {workspaceLoading ? (
          <Loader className="w-6 h-6 animate-spin my-4 text-muted-foreground" />
        ) : (
          <div className="flex flex-wrap sm:flex-nowrap py-3 gap-2">
            <Label htmlFor="link" className="sr-only">
              Invite link
            </Label>
            <Input
              id="link"
              disabled={true}
              className="disabled:opacity-100 disabled:pointer-events-none font-mono text-xs bg-muted/40"
              value={inviteUrl}
              readOnly
            />
            <Button
              type="button"
              variant="outline"
              className="shrink-0"
              size="icon"
              aria-label="Copy invite link"
              onClick={handleCopy}
            >
              {copied ? (
                <CheckIcon className="h-4 w-4 text-emerald-500" />
              ) : (
                <CopyIcon className="h-4 w-4" />
              )}
            </Button>
            <PermissionsGuard
              requiredPermission={Permissions.MANAGE_WORKSPACE_SETTINGS}
            >
              <Button
                type="button"
                variant="outline"
                className="shrink-0 gap-1.5"
                disabled={isResetting}
                onClick={() => resetInvite(workspaceId)}
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${
                    isResetting ? "animate-spin" : ""
                  }`}
                />
                Rotate
              </Button>
            </PermissionsGuard>
          </div>
        )}
      </PermissionsGuard>
    </div>
  );
};

export default InviteMember;
