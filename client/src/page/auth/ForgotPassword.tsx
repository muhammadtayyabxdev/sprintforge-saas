import { useState } from "react";
import { Link } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, KeyRound, Loader } from "lucide-react";
import Logo from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  forgotPasswordMutationFn,
  resetPasswordMutationFn,
} from "@/lib/api";
import { toast } from "@/hooks/use-toast";

const emailSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

const resetSchema = z
  .object({
    token: z.string().trim().min(16, "Enter the reset token"),
    password: z
      .string()
      .trim()
      .min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().trim().min(8),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

const ForgotPassword = () => {
  const [step, setStep] = useState<"request" | "reset" | "done">("request");
  const [issuedToken, setIssuedToken] = useState<string | null>(null);

  const emailForm = useForm<z.infer<typeof emailSchema>>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: "" },
  });

  const resetForm = useForm<z.infer<typeof resetSchema>>({
    resolver: zodResolver(resetSchema),
    defaultValues: { token: "", password: "", confirmPassword: "" },
  });

  const { mutate: requestReset, isPending: requesting } = useMutation({
    mutationFn: forgotPasswordMutationFn,
    onSuccess: (res) => {
      if (res.resetToken) {
        setIssuedToken(res.resetToken);
        resetForm.setValue("token", res.resetToken);
      }
      setStep("reset");
      toast({
        title: "Reset instructions generated",
        description: res.message,
        variant: "success",
      });
    },
    onError: (err) => {
      toast({
        title: "Request failed",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const { mutate: submitReset, isPending: resetting } = useMutation({
    mutationFn: resetPasswordMutationFn,
    onSuccess: (res) => {
      setStep("done");
      toast({
        title: "Password updated",
        description: res.message,
        variant: "success",
      });
    },
    onError: (err) => {
      toast({
        title: "Reset failed",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-background p-6">
      <div className="w-full max-w-[400px] space-y-6 rounded-xl border bg-card p-6 sm:p-8 shadow-sm">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-semibold">
            <Logo />
            <span>SprintForge</span>
          </Link>
          <KeyRound className="h-4 w-4 text-muted-foreground" />
        </div>

        {step === "request" && (
          <>
            <div className="space-y-1">
              <h1 className="text-xl font-semibold tracking-tight">
                Reset your password
              </h1>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Enter your workspace email to generate a 15-minute password
                recovery token.
              </p>
            </div>

            <Form {...emailForm}>
              <form
                onSubmit={emailForm.handleSubmit((vals) => requestReset(vals))}
                className="space-y-4"
              >
                <FormField
                  control={emailForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-medium">
                        Work Email
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="alex@company.com"
                          className="h-10"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="submit"
                  disabled={requesting}
                  className="w-full h-10"
                >
                  {requesting && <Loader className="h-4 w-4 animate-spin" />}
                  Continue
                </Button>
              </form>
            </Form>
          </>
        )}

        {step === "reset" && (
          <>
            <div className="space-y-1">
              <h1 className="text-xl font-semibold tracking-tight">
                Set a new password
              </h1>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Enter your recovery token and choose a new password (minimum 8
                characters).
              </p>
            </div>

            {issuedToken && (
              <div className="rounded-md border bg-muted/40 p-3 space-y-1">
                <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  Development Reset Token (Pre-filled)
                </p>
                <p className="font-mono text-[11px] break-all text-foreground">
                  {issuedToken}
                </p>
              </div>
            )}

            <Form {...resetForm}>
              <form
                onSubmit={resetForm.handleSubmit((vals) =>
                  submitReset({ token: vals.token, password: vals.password })
                )}
                className="space-y-4"
              >
                <FormField
                  control={resetForm.control}
                  name="token"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-medium">
                        Reset Token
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Paste 48-char reset token"
                          className="h-10 font-mono text-xs"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={resetForm.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-medium">
                        New Password
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          placeholder="Minimum 8 characters"
                          className="h-10"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={resetForm.control}
                  name="confirmPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-medium">
                        Confirm Password
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          placeholder="Re-enter password"
                          className="h-10"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button
                  type="submit"
                  disabled={resetting}
                  className="w-full h-10"
                >
                  {resetting && <Loader className="h-4 w-4 animate-spin" />}
                  Update Password
                </Button>
              </form>
            </Form>
          </>
        )}

        {step === "done" && (
          <div className="space-y-4 text-center py-2">
            <h1 className="text-lg font-semibold">Password updated</h1>
            <p className="text-xs text-muted-foreground">
              Your credentials have been reset. Sign in with your new password.
            </p>
            <Button asChild className="w-full">
              <Link to="/sign-in">Proceed to Sign in</Link>
            </Button>
          </div>
        )}

        <div className="border-t pt-4 text-center">
          <Link
            to="/sign-in"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Sign in
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
