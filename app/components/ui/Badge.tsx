import type { ReactNode } from "react";
import { cn } from "~/lib/utils";

type BadgeProps = {
  children: ReactNode;
  tone?: "default" | "accent" | "success";
  className?: string;
};

const tones = {
  default: "bg-[var(--color-bg)] text-[var(--color-muted)] border-[var(--color-line)]",
  accent: "bg-[var(--color-accent-soft)] text-[var(--color-accent-hover)] border-transparent",
  success: "bg-[var(--color-success-soft)] text-[var(--color-success)] border-transparent",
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
