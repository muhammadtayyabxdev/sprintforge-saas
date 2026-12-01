import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";
import { TaskPriorityEnum, TaskStatusEnum } from "@/constant";

const badgeVariants = cva(
  "inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground shadow hover:bg-primary/80",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
        destructive:
          "border-transparent bg-destructive text-destructive-foreground shadow hover:bg-destructive/80",
        outline: "text-foreground",
        [TaskStatusEnum.BACKLOG]:
          "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
        [TaskStatusEnum.TODO]:
          "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300",
        [TaskStatusEnum.IN_PROGRESS]:
          "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
        [TaskStatusEnum.IN_REVIEW]:
          "bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300",
        [TaskStatusEnum.DONE]:
          "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
        [TaskPriorityEnum.HIGH]:
          "bg-orange-50 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300",
        [TaskPriorityEnum.URGENT]:
          "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300",
        [TaskPriorityEnum.MEDIUM]:
          "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
        [TaskPriorityEnum.LOW]:
          "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
