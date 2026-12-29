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
  showLabel?: boolean;
};

export function ThemeToggle({
  className,
  showLabel = false,
}: ThemeToggleProps) {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, getServerTheme);
  const isDark = theme === "dark";
  const label = isDark ? "Switch to light theme" : "Switch to dark theme";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      aria-pressed={isDark}
      title={label}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xs border border-line bg-transparent text-muted transition-colors hover:border-fg hover:text-fg",
        showLabel ? "w-full px-3 py-2 text-sm font-medium" : "h-9 w-9",
        className,
      )}
    >
      {isDark ? (
        <Sun size={17} strokeWidth={1.6} aria-hidden="true" />
      ) : (
        <Moon size={17} strokeWidth={1.6} aria-hidden="true" />
      )}
      {showLabel && <span>{label}</span>}
    </button>
  );
}
