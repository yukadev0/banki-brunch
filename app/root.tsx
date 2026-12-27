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
import AppShell from "./components/AppShell";
import { getSession } from "./lib/auth.helper";
import { THEME_INIT_SCRIPT, THEME_STORAGE_KEY, setTheme } from "./lib/theme";
import "./app.css";

export const links: Route.LinksFunction = () => [];

export async function loader({ request, context }: Route.LoaderArgs) {
  const session = await getSession(context, request);
  return {
    user: session
      ? { id: session.user.id, name: session.user.name, image: session.user.image }
      : null,
  };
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
      <body>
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
      if (event.key === THEME_STORAGE_KEY && (event.newValue === "dark" || event.newValue === "light")) {
        setTheme(event.newValue);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const { user } = useRouteLoaderData<typeof loader>("root") ?? { user: null };

  return (
    <AppShell user={user}>
      <Outlet />
    </AppShell>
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
    <main className="mx-auto max-w-[1120px] px-5 py-16">
      <div className="card-surface mx-auto max-w-lg p-8 text-center">
        <p className="font-display text-3xl font-bold text-[var(--color-accent)]">
          {message}
        </p>
        <p className="mt-3 text-sm text-[var(--color-muted)]">{details}</p>
        <a
          href="/"
          className="mt-6 inline-flex items-center rounded-xl bg-[var(--color-accent)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--color-accent-hover)]"
        >
          Back to questions
        </a>
        {stack && (
          <pre className="mt-6 overflow-x-auto rounded-lg bg-[var(--color-bg)] p-4 text-left text-xs text-[var(--color-muted)]">
            <code>{stack}</code>
          </pre>
        )}
      </div>
    </main>
  );
}
