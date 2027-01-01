import { LogIn, LogOut, User } from "lucide-react";
import { Form, Link, NavLink } from "react-router";
import { ThemeToggle } from "~/components/ui/ThemeToggle";
import { routes } from "~/lib/routes";
import { useUser } from "~/lib/user-context";
import { cn } from "~/lib/utils";
import { menuRowClass, navItems, sectionLabelClass } from "./nav";
import { SearchForm } from "./SearchForm";
import type { ShellUser } from "./types";

type SiteMenuProps = {
  onNavigate: () => void;
};

export function SiteMenu({ onNavigate }: SiteMenuProps) {
  const user = useUser();
  return (
    <div
      id="site-menu"
      className="sheet absolute right-0 top-[calc(100%+10px)] w-72 max-w-[calc(100vw-2rem)] py-1.5 text-fg"
    >
      <div className="px-3 pb-2 pt-1 lg:hidden">
        <SearchForm variant="menu" onSubmit={onNavigate} />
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
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(menuRowClass, isActive && "font-medium text-accent")
            }
          >
            {item.label}
          </NavLink>
        ))}
        <div className="px-3 pb-1 pt-2 sm:hidden">
          <Link
            to={routes.questions.new}
            onClick={onNavigate}
            className="block rounded-xs bg-fg px-3 py-2 text-center text-sm font-medium text-bg transition-colors hover:bg-accent hover:text-on-accent active:translate-y-px"
          >
            Ask a Question
          </Link>
        </div>
      </nav>

      <p className={sectionLabelClass}>Account</p>

      {user ? (
        <>
          <AccountSummary user={user} />
          <NavLink
            to={routes.users.detail(user.id)}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(menuRowClass, isActive && "font-medium text-accent")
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
          <Form method="post" action={routes.logout}>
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
        <Link to={routes.login} onClick={onNavigate} className={menuRowClass}>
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
  );
}

function AccountSummary({ user }: { user: ShellUser }) {
  return (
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
        <p className="truncate text-sm font-medium text-fg">{user.name}</p>
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
          Signed in
        </p>
      </div>
    </div>
  );
}
