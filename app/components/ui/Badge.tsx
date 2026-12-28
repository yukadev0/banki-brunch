import type { ReactNode } from "react";
import { cn } from "~/lib/utils";

type BadgeProps = {
  children: ReactNode;
  tone?: "default" | "accent" | "success";
  className?: string;
};

const tones = {
  default: "bg-bg text-muted border-line",
  accent: "bg-accent-soft text-accent-hover border-transparent",
  success: "bg-success-soft text-success border-transparent",
};

export function Badge({ children, tone = "default", className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
