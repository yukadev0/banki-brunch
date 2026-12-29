import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import {
  getServerTheme,
  getTheme,
  subscribeTheme,
  toggleTheme,
} from "~/lib/theme";
import { cn } from "~/lib/utils";

type ThemeToggleProps = {
  className?: string;
  variant?: "icon" | "menu";
};

export function ThemeToggle({
  className,
  variant = "icon",
}: ThemeToggleProps) {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, getServerTheme);
  const isDark = theme === "dark";
  const label = isDark ? "Switch to light theme" : "Switch to dark theme";
  const Icon = isDark ? Sun : Moon;

  if (variant === "menu") {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={label}
        aria-pressed={isDark}
        title={label}
        className={cn(
          "flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left text-sm text-fg transition-colors hover:bg-accent-soft",
          className,
        )}
      >
        <Icon
          size={16}
          strokeWidth={1.6}
          aria-hidden="true"
          className="shrink-0 text-muted"
        />
        <span className="flex-1">Dark theme</span>
        <span
          aria-hidden="true"
          className={cn(
            "font-mono text-[11px] uppercase tracking-wider",
            isDark ? "font-medium text-accent" : "text-muted",
          )}
        >
          {isDark ? "On" : "Off"}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      aria-pressed={isDark}
      title={label}
      className={cn(
        "inline-flex h-9 w-9 items-center justify-center rounded-xs border border-line bg-transparent text-muted transition-colors hover:border-fg hover:text-fg",
        className,
      )}
    >
      <Icon size={17} strokeWidth={1.6} aria-hidden="true" />
    </button>
  );
}
