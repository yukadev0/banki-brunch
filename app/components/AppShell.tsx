import type { ReactNode } from "react";
import { SiteFooter } from "./shell/SiteFooter";
import { SiteHeader } from "./shell/SiteHeader";
import type { ShellUser } from "./shell/types";

export type { ShellUser } from "./shell/types";

export default function AppShell({
  children,
  user,
}: {
  children: ReactNode;
  user?: ShellUser | null;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-bg text-fg">
      <SiteHeader user={user} />
      <main className="mx-auto w-full max-w-290 flex-1 px-5 py-10">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
