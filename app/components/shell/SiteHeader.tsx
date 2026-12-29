import { Menu, X } from "lucide-react";
import { Link, NavLink } from "react-router";
import { cn } from "~/lib/utils";
import { navItems } from "./nav";
import { SearchForm } from "./SearchForm";
import { SiteMenu } from "./SiteMenu";
import type { ShellUser } from "./types";
import { useMenuDismiss } from "./useMenuDismiss";

export function SiteHeader({ user }: { user?: ShellUser | null }) {
  const {
    menuOpen,
    setMenuOpen,
    closeMenu,
    menuContainerRef,
    menuButtonRef,
  } = useMenuDismiss();

  return (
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
          <SearchForm variant="header" />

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

            {menuOpen && <SiteMenu user={user} onNavigate={closeMenu} />}
          </div>
        </div>
      </div>
    </header>
  );
}
