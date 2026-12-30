import type { ReactNode } from "react";
import { SiteFooter } from "./shell/SiteFooter";
import { SiteHeader } from "./shell/SiteHeader";

export default function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-bg text-fg">
      <SiteHeader />
      <main className="mx-auto w-full max-w-290 flex-1 px-2 md:px-5 py-10">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
