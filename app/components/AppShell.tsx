import { LogIn, LogOut, Menu, Search, User, X } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Form, Link, NavLink, useLocation } from "react-router";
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

const menuRowClass =
  "flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left text-sm text-fg transition-colors hover:bg-accent-soft";

const sectionLabelClass =
  "px-4 pb-1 pt-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted";

export default function AppShell({
  children,
  user,
}: {
  children: ReactNode;
  user?: ShellUser | null;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const location = useLocation();

  // Close on client-side navigation (back/forward, tag links, etc.).
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!menuOpen) return;

    const onPointerDown = (event: PointerEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="flex min-h-screen flex-col bg-bg text-fg">
      <header className="sticky top-0 z-20 border-b border-rule bg-bg">
        <div className="mx-auto flex h-17 max-w-290 items-center justify-between gap-4 px-5 md:gap-6">
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2.5"
            onClick={closeMenu}
          >
            <span aria-hidden="true" className="h-3 w-3 bg-accent" />
            <span className="font-display text-[22px] font-semibold tracking-[-0.02em]">
              Banki Brunch<span className="text-accent">.</span>
            </span>
          </Link>

          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-6 md:flex lg:gap-8"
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

          <div className="ml-auto flex items-center gap-2.5 md:gap-3">
            <Form
              method="get"
              action="/"
              role="search"
              className="hidden lg:block"
            >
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
                  className="w-40 rounded-xs border border-line bg-surface py-1.5 pl-8 pr-2.5 text-xs text-fg placeholder:text-muted focus:border-accent xl:w-48"
                />
              </label>
            </Form>

            <Link
              to="/questions/new"
              className="hidden rounded-xs bg-fg px-3.5 py-2 text-xs font-medium text-bg transition-colors hover:bg-accent hover:text-on-accent active:translate-y-px sm:inline-block"
            >
              Ask a Question
            </Link>

            <div ref={menuContainerRef} className="relative">
              <button
                ref={menuButtonRef}
                type="button"
                aria-label="Menu"
                aria-expanded={menuOpen}
                aria-controls="site-menu"
                title="Menu"
                onClick={() => setMenuOpen((open) => !open)}
                className={cn(
                  "flex h-9 w-9 cursor-pointer items-center justify-center rounded-xs border transition-colors",
                  menuOpen
                    ? "border-fg bg-fg text-bg"
                    : "border-line bg-transparent text-fg hover:border-fg hover:bg-surface",
                )}
              >
                {menuOpen ? (
                  <X size={18} strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Menu size={18} strokeWidth={1.75} aria-hidden="true" />
                )}
              </button>

              {menuOpen && (
                <div
                  id="site-menu"
                  className="sheet absolute right-0 top-[calc(100%+10px)] w-72 max-w-[calc(100vw-2rem)] py-1.5 text-fg"
                >
                  <div className="px-3 pb-2 pt-1 lg:hidden">
                    <Form
                      method="get"
                      action="/"
                      role="search"
                      onSubmit={closeMenu}
                    >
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
                          placeholder="Search questions..."
                          className="w-full rounded-xs border border-line bg-bg py-2 pl-8 pr-3 text-xs text-fg placeholder:text-muted focus:border-accent"
                        />
                      </label>
                    </Form>
                  </div>

                  <nav
                    aria-label="Mobile navigation"
                    className="border-b border-line pb-1.5 md:hidden"
                  >
                    <p className={sectionLabelClass}>Sections</p>
                    {navItems.map((item) => (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        onClick={closeMenu}
                        className={({ isActive }) =>
                          cn(
                            menuRowClass,
                            isActive && "font-medium text-accent",
                          )
                        }
                      >
                        {item.label}
                      </NavLink>
                    ))}
                    <div className="px-3 pb-1 pt-2 sm:hidden">
                      <Link
                        to="/questions/new"
                        onClick={closeMenu}
                        className="block rounded-xs bg-fg px-3 py-2 text-center text-sm font-medium text-bg transition-colors hover:bg-accent hover:text-on-accent active:translate-y-px"
                      >
                        Ask a Question
                      </Link>
                    </div>
                  </nav>

                  <p className={sectionLabelClass}>Account</p>
                  {user && (
                    <div className="flex items-center gap-3 px-4 pb-1.5 pt-1">
                      {user.image ? (
                        <img
                          src={user.image}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="h-9 w-9 shrink-0 rounded-xs border border-line object-cover"
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xs border border-line bg-bg font-display text-base font-semibold text-fg"
                        >
                          {user.name.slice(0, 1).toUpperCase()}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-fg">
                          {user.name}
                        </p>
                        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                          Signed in
                        </p>
                      </div>
                    </div>
                  )}

                  {user ? (
                    <>
                      <NavLink
                        to="/profile"
                        onClick={closeMenu}
                        className={({ isActive }) =>
                          cn(
                            menuRowClass,
                            isActive && "font-medium text-accent",
                          )
                        }
                      >
                        <User
                          size={16}
                          strokeWidth={1.6}
                          aria-hidden="true"
                          className="shrink-0 text-muted"
                        />
                        <span>Profile</span>
                      </NavLink>
                      <Form method="post" action="/logout">
                        <button type="submit" className={menuRowClass}>
                          <LogOut
                            size={16}
                            strokeWidth={1.6}
                            aria-hidden="true"
                            className="shrink-0 text-muted"
                          />
                          <span>Sign out</span>
                        </button>
                      </Form>
                    </>
                  ) : (
                    <Link
                      to="/login"
                      onClick={closeMenu}
                      className={menuRowClass}
                    >
                      <LogIn
                        size={16}
                        strokeWidth={1.6}
                        aria-hidden="true"
                        className="shrink-0 text-muted"
                      />
                      <span>Sign in</span>
                    </Link>
                  )}

                  <div className="mt-1.5 border-t border-line pt-1">
                    <p className={sectionLabelClass}>Appearance</p>
                    <ThemeToggle variant="menu" />
                  </div>
                </div>
              )}
            </div>
          </div>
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
