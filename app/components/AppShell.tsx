import { Menu, Search } from "lucide-react";
import type { ReactNode } from "react";
import { Form, Link, NavLink } from "react-router";
import { ThemeToggle } from "~/components/ui/ThemeToggle";
import { cn } from "~/lib/utils";

export type ShellUser = {
  id: string;
  name: string;
  image?: string | null;
};

const navItems = [
  { to: "/", label: "Questions", end: true },
  { to: "/tags", label: "Tags" },
  { to: "/brunch-room", label: "Brunch Room" },
];

export default function AppShell({
  children,
  user,
}: {
  children: ReactNode;
  user?: ShellUser | null;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-bg text-fg">
      <header className="sticky top-0 z-20 border-b border-rule bg-bg">
        <div className="mx-auto flex h-17 max-w-290 items-center justify-between gap-6 px-5">
          <Link to="/" className="flex shrink-0 items-center gap-2.5">
            <span aria-hidden="true" className="h-3 w-3 bg-accent" />
            <span className="font-display text-[22px] font-semibold tracking-[-0.02em]">
              Banki Brunch<span className="text-accent">.</span>
            </span>
          </Link>

          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-6 md:flex"
          >
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "border-b-2 py-1 text-sm transition-colors",
                    isActive
                      ? "border-accent font-medium text-fg"
                      : "border-transparent text-muted hover:text-fg",
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <Form method="get" action="/" role="search">
              <label className="relative block">
                <span className="sr-only">Search questions</span>
                <Search
                  size={14}
                  strokeWidth={1.75}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted"
                />
                <input
                  type="search"
                  name="q"
                  placeholder="Search..."
                  className="w-36 rounded-xs border border-line bg-surface py-1.5 pl-8 pr-2.5 text-xs text-fg placeholder:text-muted focus:border-accent lg:w-44"
                />
              </label>
            </Form>
            <ThemeToggle />
            <Link
              to="/questions/new"
              className="rounded-xs bg-fg px-3.5 py-2 text-xs font-medium text-bg transition-colors hover:bg-accent hover:text-on-accent"
            >
              Ask a Question
            </Link>
            {user ? (
              <div className="flex items-center gap-2.5 border-l border-line pl-3">
                <Link
                  to="/profile"
                  title="Your profile"
                  className="max-w-27.5 truncate text-xs font-medium text-fg hover:text-accent"
                >
                  {user.name}
                </Link>
                <Form method="post" action="/logout">
                  <button
                    type="submit"
                    className="text-xs text-muted underline-offset-4 hover:text-fg hover:underline"
                  >
                    Sign out
                  </button>
                </Form>
              </div>
            ) : (
              <Link
                to="/login"
                className="text-xs font-medium text-muted underline-offset-4 hover:text-fg hover:underline"
              >
                Sign in
              </Link>
            )}
          </div>

          <details className="relative md:hidden">
            <summary
              aria-label="Toggle navigation"
              className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-xs border border-line bg-transparent [&::-webkit-details-marker]:hidden"
            >
              <Menu size={18} strokeWidth={1.6} aria-hidden="true" />
            </summary>
            <div className="absolute right-0 top-11 w-60 rounded-xs border border-rule bg-surface p-3">
              <div className="flex flex-col divide-y divide-line">
                {navItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      cn(
                        "py-2.5 text-sm font-medium",
                        isActive ? "text-accent" : "text-fg",
                      )
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </div>
              <div className="mt-2 border-t border-line pt-3">
                <ThemeToggle showLabel />
              </div>
              <Link
                to="/questions/new"
                className="mt-3 block rounded-xs bg-fg px-3 py-2 text-center text-sm font-medium text-bg"
              >
                Ask a Question
              </Link>
              <div className="mt-2 border-t border-line pt-2 text-sm">
                {user ? (
                  <>
                    <Link
                      to="/profile"
                      className="block py-2 font-medium text-fg"
                    >
                      {user.name} · Profile
                    </Link>
                    <Form method="post" action="/logout">
                      <button
                        type="submit"
                        className="w-full py-1 text-left text-muted hover:text-fg"
                      >
                        Sign out
                      </button>
                    </Form>
                  </>
                ) : (
                  <Link
                    to="/login"
                    className="block py-2 text-muted hover:text-fg"
                  >
                    Sign in
                  </Link>
                )}
              </div>
            </div>
          </details>
        </div>
      </header>

      <main className="mx-auto w-full max-w-290 flex-1 px-5 py-10">
        {children}
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-290 flex-wrap items-center justify-between gap-3 px-5 py-6 text-xs text-muted">
          <span>Banki Brunch · A place to ask, answer and learn together.</span>
          <span className="font-mono text-[11px] tracking-wide">
            Fraunces · Inter · IBM Plex Mono
          </span>
        </div>
      </footer>
    </div>
  );
}
