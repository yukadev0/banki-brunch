import { Link } from "react-router";
import { ArrowRight, MessageSquare } from "lucide-react";

export function BrunchRoomPromoCard() {
  return (
    <div className="rounded-2xl border border-line bg-accent-soft p-5">
      <div className="flex items-center gap-2 font-display text-base font-semibold">
        <MessageSquare size={17} strokeWidth={1.75} className="text-accent" aria-hidden="true" />
        Brunch Room
      </div>
      <p className="mt-2 text-sm text-muted">
        Join a live table, drop a question in the queue, and share hints in real time.
      </p>
      <Link
        to="/brunch-room"
        className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-accent-hover hover:underline"
      >
        Open the room
        <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
      </Link>
    </div>
  );
}
