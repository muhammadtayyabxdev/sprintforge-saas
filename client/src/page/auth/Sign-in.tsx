import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import Logo from "@/components/logo";
import GoogleOauthButton from "@/components/auth/google-oauth-button";
import { useMutation } from "@tanstack/react-query";
import { loginMutationFn } from "@/lib/api";
import { toast } from "@/hooks/use-toast";
import { Loader } from "lucide-react";

const SignIn = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnUrl = searchParams.get("returnUrl");

  const { mutate, isPending } = useMutation({
    mutationFn: loginMutationFn,
  });

  const formSchema = z.object({
    email: z
      .string()
      .trim()
      .min(1, { message: "Email is required" })
      .email("Invalid email address"),
    password: z.string().trim().min(1, {
      message: "Password is required",
    }),
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    if (isPending) return;

    mutate(values, {
      onSuccess: (data) => {
        const user = data.user;
        const decodedUrl = returnUrl ? decodeURIComponent(returnUrl) : null;
        const targetWorkspace = user.currentWorkspace
          ? `/workspace/${user.currentWorkspace}`
          : "/workspace/onboarding";
        navigate(decodedUrl || targetWorkspace);
      },
      onError: (error) => {
        toast({
          title: "Authentication failed",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  };

  return (
    <div className="grid min-h-svh lg:grid-cols-12 bg-background">
      {/* Left Architectural Brand Panel */}
      <div className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-[#0B0C0E] text-zinc-100 p-10 border-r border-zinc-800/80 bg-architectural-grid">
        <Link
          to="/"
          className="flex items-center gap-2.5 font-semibold tracking-tight text-base text-white w-fit"
        >
          <Logo className="bg-zinc-100 text-zinc-950" />
          <span>SprintForge</span>
        </Link>

        <div className="space-y-8 max-w-md">
          <div className="space-y-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-zinc-400">
              Engineering Operations
            </p>
            <h1 className="text-3xl font-semibold tracking-tight leading-[1.15] text-white">
              Operational clarity for high-velocity product teams.
            </h1>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Multi-tenant workspaces, role-scoped permissions, live Kanban
              synchronization, and immutable audit trails in one quiet system.
            </p>
          </div>

          <div className="space-y-3 border-t border-zinc-800/90 pt-6">
            <div className="flex items-baseline gap-3 text-xs">
              <span className="font-mono text-zinc-500">01</span>
              <span className="text-zinc-300">
                Strict workspace isolation with Owner, Admin &amp; Member RBAC
              </span>
            </div>
            <div className="flex items-baseline gap-3 text-xs">
              <span className="font-mono text-zinc-500">02</span>
              <span className="text-zinc-300">
                Real-time WebSocket board sync &amp; single-pass sprint telemetry
              </span>
            </div>
            <div className="flex items-baseline gap-3 text-xs">
              <span className="font-mono text-zinc-500">03</span>
              <span className="text-zinc-300">
                ACID-backed workspace transactions and activity audit logging
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-zinc-500 font-mono">
          <span>SPRINTFORGE WORKSPACE OS</span>
          <span>V2.0</span>
        </div>
      </div>

      {/* Right Sign-In Form */}
      <div className="lg:col-span-7 flex flex-col justify-center items-center p-6 sm:p-10">
        <div className="w-full max-w-[380px] space-y-6">
          <div className="flex items-center gap-2 lg:hidden mb-2">
            <Logo />
            <span className="font-semibold tracking-tight text-base">
              SprintForge
            </span>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-2xl font-semibold tracking-tight">
              Sign in to workspace
            </h2>
            <p className="text-sm text-muted-foreground">
              Enter your credentials to access your team operations.
            </p>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <GoogleOauthButton label="Login" />

              <div className="relative text-center text-xs after:absolute after:inset-0 after:top-1/2 after:z-0 after:flex after:items-center after:border-t after:border-border">
                <span className="relative z-10 bg-background px-2.5 uppercase tracking-wider text-muted-foreground">
                  or continue with email
                </span>
              </div>

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-medium">
                      Work Email
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="alex@company.com"
                        className="h-10 bg-card"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center justify-between">
                      <FormLabel className="text-xs font-medium">
                        Password
                      </FormLabel>
                      <Link
                        to="/forgot-password"
                        className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-4"
                      >
                        Forgot password?
                      </Link>
                    </div>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder="••••••••"
                        className="h-10 bg-card"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button
                disabled={isPending}
                type="submit"
                className="w-full h-10 font-medium"
              >
                {isPending && <Loader className="animate-spin" />}
                Sign in
              </Button>
            </form>
          </Form>

          <p className="text-center text-sm text-muted-foreground">
            Don&apos;t have a workspace yet?{" "}
            <Link
              to="/sign-up"
              className="font-medium text-foreground underline underline-offset-4 hover:opacity-80"
            >
              Create account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default SignIn;
