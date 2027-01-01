import { eq } from "drizzle-orm";
import { useEffect } from "react";
import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useRouteLoaderData,
} from "react-router";

import type { Route } from "./+types/root";
import "./app.css";
import AppShell from "./components/AppShell";
import { user } from "./db/schemas";
import { getSession } from "./lib/auth.helper";
import { routes } from "./lib/routes";
import { setTheme, THEME_INIT_SCRIPT, THEME_STORAGE_KEY } from "./lib/theme";
import { UserProvider } from "./lib/user-context";

export const links: Route.LinksFunction = () => [];

export async function loader({ request, context }: Route.LoaderArgs) {
  const session = await getSession(context, request);
  if (!session) return { user: null };

  const rows = await context.db
    .select()
    .from(user)
    .where(eq(user.id, session.user.id))
    .limit(1);

  return { user: rows[0] ?? null };
}

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <Meta />
        <Links />
      </head>
      <body className="bg-bg text-fg">
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (
        event.key === THEME_STORAGE_KEY &&
        (event.newValue === "dark" || event.newValue === "light")
      ) {
        setTheme(event.newValue);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const { user } = useRouteLoaderData<typeof loader>("root") ?? { user: null };

  return (
    <UserProvider user={user}>
      <AppShell>
        <Outlet />
      </AppShell>
    </UserProvider>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Something went wrong";
  let details = "An unexpected error occurred.";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "Page not found" : `Error ${error.status}`;
    details =
      error.status === 404
        ? "This page does not exist. Head back to the questions."
        : error.statusText || details;
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <main className="mx-auto min-h-screen max-w-280 bg-bg px-5 py-20 text-fg">
      <div className="mx-auto max-w-lg border-t-2 border-rule pt-8 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
          Error
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-fg">
          {message}
        </h1>
        <p className="mt-3 text-sm text-muted">{details}</p>
        <a
          href={routes.home}
          className="mt-6 inline-flex items-center justify-center rounded-xs border border-accent bg-accent px-5 py-2.5 text-sm font-medium text-on-accent transition-colors hover:border-accent-hover hover:bg-accent-hover"
        >
          Back to questions
        </a>
        {stack && (
          <pre className="mt-6 overflow-x-auto rounded-xs border border-line bg-surface p-4 text-left font-mono text-xs text-muted">
            <code>{stack}</code>
          </pre>
        )}
      </div>
    </main>
  );
}
