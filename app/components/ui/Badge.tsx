import type { ReactNode } from "react";
import { cn } from "~/lib/utils";

type BadgeProps = {
  children: ReactNode;
  tone?: "default" | "accent" | "success";
  className?: string;
};

const tones = {
  default: "border-line text-muted",
  accent: "border-accent/45 text-accent",
  success: "border-success/50 text-success",
};

export function Badge({ children, tone = "default", className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-xs border bg-transparent px-1.5 py-0.5 font-mono text-[11px] font-medium leading-none tracking-wide",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
