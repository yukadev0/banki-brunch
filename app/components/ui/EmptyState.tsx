import type { ReactNode } from "react";

type EmptyStateProps = {
  title: string;
  description: string;
  action?: ReactNode;
  as?: "h1" | "h2";
};

export function EmptyState({ title, description, action, as = "h2" }: EmptyStateProps) {
  const Heading = as;
  return (
    <div className="flex flex-col items-center border-y border-line px-6 py-14 text-center">
      <span aria-hidden="true" className="font-display text-2xl italic text-accent">
        §
      </span>
      <Heading className="mt-3 font-display text-2xl font-semibold tracking-tight">{title}</Heading>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
