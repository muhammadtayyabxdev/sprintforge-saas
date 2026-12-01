import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  GitBranch,
  Kanban,
  Lock,
  Moon,
  Paperclip,
  ShieldCheck,
  Sun,
  Zap,
} from "lucide-react";
import Logo from "@/components/logo";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/context/theme-provider";
import useAuth from "@/hooks/api/use-auth";

const FEATURES = [
  {
    icon: GitBranch,
    title: "Sprint Planning & Burndown",
    description:
      "Plan time-boxed sprints, track ideal vs. actual remaining burndown curves, and automatically roll unfinished tasks back to backlog.",
  },
  {
    icon: Kanban,
    title: "Real-Time Kanban & Table Views",
    description:
      "Drag tasks across Backlog, To Do, In Progress, In Review, and Done with instant WebSocket synchronization across your entire team.",
  },
  {
    icon: ShieldCheck,
    title: "Granular Multi-Tenant RBAC",
    description:
      "Strict workspace tenant isolation backed by 15 permission scopes across Owner, Admin, and Member roles.",
  },
  {
    icon: Paperclip,
    title: "Subtasks, Threads & Attachments",
    description:
      "Slide-over task drawer with inline checklists, real-time comments, and magic-byte validated file attachments.",
  },
  {
    icon: BarChart3,
    title: "Velocity & Workload Reports",
    description:
      "Single-pass MongoDB $facet analytics, sprint velocity bar charts, team workload distribution, and one-click CSV exports.",
  },
  {
    icon: Activity,
    title: "Immutable Audit & Cmd+K Palette",
    description:
      "Every workspace change records an audit entry while Cmd+K lets engineers jump across projects, tasks, and sprints.",
  },
];

const PLANS = [
  {
    name: "Team Starter",
    price: "$0",
    cadence: "Self-hosted / Free tier",
    description: "Complete workspace operations for small product pods.",
    cta: "Start free workspace",
    href: "/sign-up",
    highlighted: false,
    items: [
      "Up to 3 multi-tenant workspaces",
      "Kanban board, subtasks & comments",
      "Sprint planning & burndown charts",
      "Socket.IO live board updates",
    ],
  },
  {
    name: "Engineering Pro",
    price: "$14",
    cadence: "per active member / month",
    description: "Built for fast-moving engineering organizations.",
    cta: "Launch Pro trial",
    href: "/sign-up",
    highlighted: true,
    items: [
      "Unlimited workspaces, projects & sprints",
      "Owner, Admin & Member RBAC enforcement",
      "Executive Velocity Reports & CSV export",
      "Immutable workspace audit trail & attachments",
    ],
  },
  {
    name: "Enterprise Cloud",
    price: "Custom",
    cadence: "Dedicated Replica Set + SLA",
    description: "For security-reviewed deployments and custom compliance.",
    cta: "Sign in to workspace",
    href: "/sign-in",
    highlighted: false,
    items: [
      "Dedicated MongoDB Replica Set cluster",
      "ACID multi-document transaction isolation",
      "Google OAuth 2.0 SSO & HTTP-only sessions",
      "Custom Docker / Render / Vercel pipelines",
    ],
  },
];

const Landing = () => {
  const { resolvedTheme, setTheme } = useTheme();
  const { data: authData } = useAuth();
  const user = authData?.user;
  const currentWsId =
    typeof user?.currentWorkspace === "string"
      ? user.currentWorkspace
      : user?.currentWorkspace?._id;
  const workspaceUrl = user
    ? currentWsId
      ? `/workspace/${currentWsId}`
      : "/workspace/onboarding"
    : "/sign-in";

  return (
    <div className="min-h-svh bg-background text-foreground flex flex-col">
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            to="/"
            className="flex items-center gap-2.5 font-semibold tracking-tight"
          >
            <Logo />
            <span>SprintForge</span>
          </Link>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-6 text-xs font-medium text-muted-foreground"
          >
            <a href="#features" className="hover:text-foreground transition-colors">
              Features
            </a>
            <a href="#architecture" className="hover:text-foreground transition-colors">
              Architecture
            </a>
            <a href="#pricing" className="hover:text-foreground transition-colors">
              Pricing
            </a>
          </nav>

          <div className="flex items-center gap-2">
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

            {user ? (
              <Button asChild size="sm" className="h-8 gap-1.5">
                <Link to={workspaceUrl}>
                  Open Workspace
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm" className="h-8">
                  <Link to="/sign-in">Sign in</Link>
                </Button>
                <Button asChild size="sm" className="h-8">
                  <Link to="/sign-up">Get started</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="border-b">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24 grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 font-mono text-[11px] text-muted-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                B2B PROJECT &amp; SPRINT OPERATIONS OS
              </div>

              <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.08]">
                Ship sprints with operational clarity, not spreadsheet chaos.
              </h1>

              <p className="max-w-xl text-sm sm:text-base leading-relaxed text-muted-foreground">
                SprintForge unites multi-tenant workspaces, role-based access
                control, real-time Kanban execution, sprint burndown charts, and
                executive velocity reports in one fast Swiss-monochrome system.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button asChild size="lg" className="h-10 gap-2">
                  <Link to={user ? workspaceUrl : "/sign-up"}>
                    {user ? "Go to Dashboard" : "Create Free Workspace"}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                {!user && (
                  <Button asChild variant="outline" size="lg" className="h-10">
                    <Link to="/sign-in">Sign in to existing team</Link>
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-4 border-t pt-6 max-w-md">
                <div>
                  <div className="font-mono text-lg font-semibold tabular-nums">
                    ACID
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    Replica Set Writes
                  </div>
                </div>
                <div>
                  <div className="font-mono text-lg font-semibold tabular-nums">
                    15+
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    RBAC Permissions
                  </div>
                </div>
                <div>
                  <div className="font-mono text-lg font-semibold tabular-nums">
                    WS
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    Socket.IO Live Sync
                  </div>
                </div>
              </div>
            </div>

            {/* Architectural Workspace Preview Panel */}
            <div className="lg:col-span-5">
              <div className="rounded-xl border bg-card p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b pb-3">
                  <div className="space-y-0.5">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                      Acme Engineering / Sprint 25
                    </div>
                    <div className="text-sm font-semibold">
                      Collaboration &amp; Analytics
                    </div>
                  </div>
                  <span className="rounded border bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                    ACTIVE
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2.5 text-center">
                  <div className="rounded-lg border bg-background p-2.5">
                    <div className="font-mono text-lg font-semibold tabular-nums">
                      10
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      Sprint Scope
                    </div>
                  </div>
                  <div className="rounded-lg border bg-background p-2.5">
                    <div className="font-mono text-lg font-semibold tabular-nums">
                      4
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      In Review
                    </div>
                  </div>
                  <div className="rounded-lg border bg-background p-2.5">
                    <div className="font-mono text-lg font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                      92%
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      Velocity
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  {[
                    { code: "SF-204A", title: "Socket.IO room handshake", tag: "DONE" },
                    { code: "SF-891C", title: "Task Drawer file attachments", tag: "IN REVIEW" },
                    { code: "SF-512E", title: "Sprint burndown analytics", tag: "IN PROGRESS" },
                  ].map((item) => (
                    <div
                      key={item.code}
                      className="flex items-center justify-between rounded-md border bg-background px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {item.code}
                        </span>
                        <span className="truncate font-medium">
                          {item.title}
                        </span>
                      </div>
                      <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                        {item.tag}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section id="features" className="border-b py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
            <div className="max-w-2xl space-y-2">
              <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                Core Capabilities
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                Engineered for product squads, not casual to-do lists.
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature) => (
                <div
                  key={feature.title}
                  className="rounded-xl border bg-card p-5 space-y-2.5"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-md border bg-background">
                    <feature.icon className="h-4 w-4 text-foreground" />
                  </div>
                  <h3 className="text-sm font-semibold tracking-tight">
                    {feature.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Security & Architecture Band */}
        <section id="architecture" className="border-b bg-muted/25 py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 grid gap-8 md:grid-cols-2 md:items-center">
            <div className="space-y-3">
              <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                Production Architecture
              </p>
              <h2 className="text-2xl font-semibold tracking-tight">
                Security-first multi-tenant isolation from cookie to database.
              </h2>
              <p className="text-xs sm:text-sm leading-relaxed text-muted-foreground">
                Built on TypeScript end-to-end with Passport HTTP-only signed
                sessions, Helmet headers, tiered rate limiting, Zod schema
                guards, ReDoS-safe search escaping, and magic-byte verified
                attachments.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg border bg-card p-4 space-y-1">
                <Lock className="h-4 w-4 text-muted-foreground" />
                <div className="font-semibold">HttpOnly Sessions</div>
                <p className="text-muted-foreground text-[11px]">
                  XSS-resistant session cookies with Passport deserialization.
                </p>
              </div>
              <div className="rounded-lg border bg-card p-4 space-y-1">
                <Zap className="h-4 w-4 text-muted-foreground" />
                <div className="font-semibold">$facet Aggregation</div>
                <p className="text-muted-foreground text-[11px]">
                  Single-pass MongoDB metrics and reports without N+1 queries.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
            <div className="max-w-2xl space-y-2">
              <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                Transparent Plans
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                Predictable tiers for teams at every stage.
              </h2>
            </div>

            <div className="grid gap-5 lg:grid-cols-3">
              {PLANS.map((plan) => (
                <div
                  key={plan.name}
                  className={`rounded-xl border bg-card p-6 flex flex-col justify-between gap-6 ${
                    plan.highlighted ? "ring-1 ring-foreground" : ""
                  }`}
                >
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold">{plan.name}</h3>
                        {plan.highlighted && (
                          <span className="rounded border px-2 py-0.5 font-mono text-[10px]">
                            RECOMMENDED
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {plan.description}
                      </p>
                    </div>

                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-semibold tracking-tight tabular-nums">
                        {plan.price}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {plan.cadence}
                      </span>
                    </div>

                    <ul className="space-y-2 border-t pt-4">
                      {plan.items.map((item) => (
                        <li
                          key={item}
                          className="flex items-center gap-2 text-xs text-muted-foreground"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-foreground" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Button
                    asChild
                    variant={plan.highlighted ? "default" : "outline"}
                    className="w-full"
                  >
                    <Link to={plan.href}>{plan.cta}</Link>
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t py-8">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <Logo />
            <span className="font-medium text-foreground">SprintForge</span>
            <span>— Engineering Project &amp; Sprint Operations</span>
          </div>
          <div className="flex items-center gap-5">
            <a href="#features" className="hover:text-foreground">
              Features
            </a>
            <a href="#pricing" className="hover:text-foreground">
              Pricing
            </a>
            <Link to="/sign-in" className="hover:text-foreground">
              Sign in
            </Link>
            <Link to="/sign-up" className="hover:text-foreground">
              Create account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
