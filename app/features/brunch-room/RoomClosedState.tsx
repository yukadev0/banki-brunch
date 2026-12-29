import { Link } from "react-router";
import { EmptyState } from "~/components/ui/EmptyState";

export function RoomClosedState() {
  return (
    <EmptyState
      title="The Brunch Room is not open yet"
      description="Sign in with Discord to host the first live session and start the question queue."
      action={
        <Link
          to="/login?redirectTo=/brunch-room"
          className="inline-flex items-center justify-center rounded-xs border border-accent bg-accent px-5 py-2.5 text-sm font-medium text-on-accent transition-colors hover:border-accent-hover hover:bg-accent-hover"
        >
          Sign in with Discord
        </Link>
      }
    />
  );
}
