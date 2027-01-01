import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import { routes } from "~/lib/routes";

export function BrunchRoomPromoCard() {
  return (
    <div className="border-t-2 border-rule pt-4">
      <p className="font-mono text-[11px] uppercase tracking-wider text-muted">Live session</p>
      <h3 className="mt-1 font-display text-xl font-semibold">Brunch Room</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Pull up a chair. Drop a question in the queue and trade hints over coffee.
      </p>
      <Link
        to={routes.brunchRoom}
        className="mt-4 inline-flex items-center gap-1.5 border-b border-accent pb-0.5 text-sm font-medium text-accent hover:text-accent-hover"
      >
        Open the room
        <ArrowRight size={14} strokeWidth={1.6} aria-hidden="true" className="shrink-0" />
      </Link>
    </div>
  );
}
