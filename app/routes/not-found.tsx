import { Link } from "react-router";
import { EmptyState } from "~/components/ui/EmptyState";

export const meta = () => [{ title: "Not Found — Banki Brunch" }];

export default function NotFound() {
  return (
    <EmptyState
      title="Page not found"
      description="That page does not exist. Try heading back to the questions."
      action={
        <Link
          to="/"
          className="inline-flex items-center rounded-xl bg-[var(--color-accent)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--color-accent-hover)]"
        >
          Back to questions
        </Link>
      }
    />
  );
}
