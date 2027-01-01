import { routes } from "~/lib/routes";

export const navItems: { to: string; label: string; end?: boolean }[] = [
  { to: routes.home, label: "Questions", end: true },
  { to: routes.tags.index, label: "Tags" },
  { to: routes.brunchRoom, label: "Brunch Room" },
];

export const menuRowClass =
  "flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left text-sm text-fg transition-colors hover:bg-accent-soft";

export const sectionLabelClass =
  "px-4 pb-1 pt-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted";
