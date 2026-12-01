import {
  Briefcase,
  Code2,
  Cpu,
  Database,
  FolderKanban,
  Globe,
  Layers,
  Shield,
  Terminal,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export const PROJECT_ICON_OPTIONS: {
  key: string;
  label: string;
  icon: LucideIcon;
}[] = [
  { key: "layers", label: "Layers", icon: Layers },
  { key: "code", label: "Code", icon: Code2 },
  { key: "database", label: "Data", icon: Database },
  { key: "globe", label: "Web", icon: Globe },
  { key: "shield", label: "Security", icon: Shield },
  { key: "terminal", label: "CLI", icon: Terminal },
  { key: "cpu", label: "Infra", icon: Cpu },
  { key: "briefcase", label: "Ops", icon: Briefcase },
];

export const PROJECT_COLOR_OPTIONS: {
  key: string;
  label: string;
  swatch: string;
  badge: string;
}[] = [
  {
    key: "zinc",
    label: "Carbon",
    swatch: "bg-zinc-600",
    badge:
      "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700",
  },
  {
    key: "blue",
    label: "Cobalt",
    swatch: "bg-blue-600",
    badge:
      "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-900",
  },
  {
    key: "teal",
    label: "Teal",
    swatch: "bg-teal-600",
    badge:
      "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-900",
  },
  {
    key: "emerald",
    label: "Emerald",
    swatch: "bg-emerald-600",
    badge:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-900",
  },
  {
    key: "amber",
    label: "Amber",
    swatch: "bg-amber-500",
    badge:
      "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900",
  },
  {
    key: "rose",
    label: "Crimson",
    swatch: "bg-rose-600",
    badge:
      "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-900",
  },
];

export const DEFAULT_PROJECT_ICON = "layers:zinc";

function parseProjectIcon(value?: string | null): {
  iconKey: string;
  colorKey: string;
} {
  if (!value || typeof value !== "string" || !value.includes(":")) {
    return { iconKey: "default", colorKey: "zinc" };
  }
  const [iconKey, colorKey] = value.split(":");
  return {
    iconKey: iconKey || "default",
    colorKey: colorKey || "zinc",
  };
}

export function ProjectIcon({
  value,
  size = "sm",
  className,
}: {
  value?: string | null;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}) {
  const { iconKey, colorKey } = parseProjectIcon(value);
  const iconEntry = PROJECT_ICON_OPTIONS.find((item) => item.key === iconKey);
  const colorEntry =
    PROJECT_COLOR_OPTIONS.find((item) => item.key === colorKey) ||
    PROJECT_COLOR_OPTIONS[0];

  const IconComponent = iconEntry ? iconEntry.icon : FolderKanban;

  const boxSizes = {
    xs: "h-5 w-5 rounded-[4px]",
    sm: "h-7 w-7 rounded-md",
    md: "h-9 w-9 rounded-lg",
    lg: "h-11 w-11 rounded-lg",
  };

  const iconSizes = {
    xs: "h-3 w-3",
    sm: "h-3.5 w-3.5",
    md: "h-4 w-4",
    lg: "h-5 w-5",
  };

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center border",
        boxSizes[size],
        colorEntry.badge,
        className
      )}
    >
      <IconComponent className={iconSizes[size]} strokeWidth={1.9} />
    </span>
  );
}

export function ProjectIconPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (nextValue: string) => void;
}) {
  const { iconKey, colorKey } = parseProjectIcon(value);
  const activeIcon =
    PROJECT_ICON_OPTIONS.some((item) => item.key === iconKey) ? iconKey : "layers";
  const activeColor =
    PROJECT_COLOR_OPTIONS.some((item) => item.key === colorKey)
      ? colorKey
      : "zinc";

  return (
    <div className="space-y-3 rounded-lg border bg-muted/30 p-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">
          Icon &amp; Accent
        </span>
        <ProjectIcon value={`${activeIcon}:${activeColor}`} size="md" />
      </div>

      <div className="grid grid-cols-8 gap-1.5">
        {PROJECT_ICON_OPTIONS.map((item) => {
          const Icon = item.icon;
          const selected = activeIcon === item.key;
          return (
            <button
              key={item.key}
              type="button"
              title={item.label}
              onClick={() => onChange(`${item.key}:${activeColor}`)}
              className={cn(
                "flex h-8 w-full items-center justify-center rounded-md border text-muted-foreground transition-colors",
                selected
                  ? "border-foreground bg-foreground text-background"
                  : "border-transparent bg-background hover:border-border hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4" strokeWidth={1.8} />
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2 pt-1">
        <span className="text-[11px] uppercase tracking-wider text-muted-foreground mr-1">
          Tone
        </span>
        {PROJECT_COLOR_OPTIONS.map((tone) => {
          const selected = activeColor === tone.key;
          return (
            <button
              key={tone.key}
              type="button"
              title={tone.label}
              onClick={() => onChange(`${activeIcon}:${tone.key}`)}
              className={cn(
                "h-5 w-5 rounded-full transition-transform",
                tone.swatch,
                selected
                  ? "ring-2 ring-foreground ring-offset-2 ring-offset-background scale-110"
                  : "opacity-75 hover:opacity-100"
              )}
            />
          );
        })}
      </div>
    </div>
  );
}
