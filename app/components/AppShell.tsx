import type { ReactNode } from "react";
import { Link, NavLink } from "react-router";
import { Coffee, Menu, Plus, Search } from "lucide-react";
import { ThemeToggle } from "~/components/ui/ThemeToggle";
import { cn } from "~/lib/utils";

const navItems = [
  { to: "/", label: "Questions", end: true },
  { to: "/tags", label: "Tags" },
  { to: "/brunch-room", label: "Brunch Room" },
];

export default function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[var(--color-bg)]">
      <header className="sticky top-0 z-20 border-b border-[var(--color-line)] bg-[var(--color-bg)]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1120px] items-center justify-between gap-4 px-5">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-accent)] text-white">
              <Coffee size={19} strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight">
              Banki Brunch
            </span>
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-[var(--color-accent-soft)] text-[var(--color-accent-hover)]"
                      : "text-[var(--color-muted)] hover:bg-[var(--color-accent-soft)] hover:text-[var(--color-fg)]",
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            <ThemeToggle />
            <label className="relative">
              <span className="sr-only">Search questions</span>
              <Search
                size={16}
                strokeWidth={1.75}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-muted)]"
              />
              <input
                type="search"
                placeholder="Search..."
                className="w-44 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] py-2 pl-9 pr-3 text-sm placeholder:text-[var(--color-muted)] focus:border-[var(--color-accent)] focus:outline-none"
              />
            </label>
            <Link
              to="/questions/new"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--color-accent)] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[var(--color-accent-hover)]"
            >
              <Plus size={15} strokeWidth={2} aria-hidden="true" />
              Ask a Question
            </Link>
          </div>

          <details className="md:hidden">
            <summary
              aria-label="Toggle navigation"
              className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] [&::-webkit-details-marker]:hidden"
            >
              <Menu size={18} strokeWidth={1.75} aria-hidden="true" />
            </summary>
            <div className="absolute right-5 top-16 w-52 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-2 shadow-sm">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className="block rounded-lg px-3 py-2 text-sm font-medium text-[var(--color-fg)] hover:bg-[var(--color-accent-soft)]"
                >
                  {item.label}
                </NavLink>
              ))}
              <div className="mt-1 border-t border-[var(--color-line)] pt-2">
                <ThemeToggle showLabel />
              </div>
              <Link
                to="/questions/new"
                className="mt-1 block rounded-lg bg-[var(--color-accent)] px-3 py-2 text-sm font-semibold text-white"
              >
                Ask a Question
              </Link>
            </div>
          </details>
        </div>
      </header>

      <main className="mx-auto max-w-[1120px] px-5 py-8">{children}</main>

      <footer className="mx-auto max-w-[1120px] px-5 pb-10 pt-4 text-xs text-[var(--color-muted)]">
        Banki Brunch · A place to ask, answer and learn together.
      </footer>
    </div>
  );
}
