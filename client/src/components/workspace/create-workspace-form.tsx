import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "../ui/textarea";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createWorkspaceMutationFn } from "@/lib/api";
import { useNavigate } from "react-router-dom";
import { toast } from "@/hooks/use-toast";
import { Loader } from "lucide-react";

export default function CreateWorkspaceForm({
  onClose,
}: {
  onClose: () => void;
}) {
  const navigate = useNavigate();

  const queryClient = useQueryClient();

  const { mutate, isPending } = useMutation({
    mutationFn: createWorkspaceMutationFn,
  });

  const formSchema = z.object({
    name: z.string().trim().min(1, {
      message: "Workspace name is required",
    }),
    description: z.string().trim(),
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      description: "",
    },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    if (isPending) return;
    mutate(values, {
      onSuccess: (data) => {
        queryClient.resetQueries({
          queryKey: ["userWorkspaces"],
        });

        const workspace = data.workspace;
        onClose();
        navigate(`/workspace/${workspace._id}`);
      },
      onError: (error) => {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  };

  return (
    <main className="w-full flex flex-row min-h-[590px] h-auto max-w-full">
      <div className="h-full px-10 py-10 flex-1">
        <div className="mb-5">
          <h1 className="text-2xl tracking-tight text-foreground font-semibold mb-1.5 text-center sm:text-left">
            Create a Workspace
          </h1>
          <p className="text-muted-foreground text-sm leading-relaxed">
            Centralize engineering projects, sprint boards, and role-scoped team
            operations in one workspace.
          </p>
        </div>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <div className="mb-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm">Workspace name</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Acme Engineering"
                        className="h-10"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      This is the name of your company, team or organization.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <div className="mb-4">
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm">
                      Workspace description
                      <span className="text-xs font-normal text-muted-foreground ml-2">
                        Optional
                      </span>
                    </FormLabel>
                    <FormControl>
                      <Textarea
                        rows={5}
                        placeholder="Engineering sprints, architecture milestones, and product delivery."
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Get your members on board with a few words about your
                      Workspace.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <Button
              disabled={isPending}
              className="w-full h-10 font-medium"
              type="submit"
            >
              {isPending && <Loader className="animate-spin" />}
              Create Workspace
            </Button>
          </form>
        </Form>
      </div>
      <div className="hidden md:flex flex-1 shrink-0 flex-col justify-between bg-[#0B0C0E] text-zinc-100 p-8 border-l border-zinc-800/80 bg-architectural-grid">
        <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-400">
          SprintForge Workspace Provisioning
        </div>
        <div className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight text-white leading-snug">
            Isolated tenant boundaries built for engineering execution.
          </h2>
          <div className="space-y-2.5 border-t border-zinc-800/90 pt-4 text-xs text-zinc-300">
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-zinc-500">01</span>
              <span>Role-scoped Owner, Admin &amp; Member RBAC guards</span>
            </div>
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-zinc-500">02</span>
              <span>Sprint planning, burndown curves &amp; backlog rollover</span>
            </div>
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-zinc-500">03</span>
              <span>ACID Replica Set writes &amp; real-time Socket.IO sync</span>
            </div>
          </div>
        </div>
        <div className="font-mono text-[10px] text-zinc-500">
          MULTI-TENANT OPERATIONS OS
        </div>
      </div>
    </main>
  );
}
