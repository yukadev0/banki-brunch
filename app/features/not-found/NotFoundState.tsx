import { Link } from "react-router";
import { EmptyState } from "~/components/ui/EmptyState";
import { routes } from "~/lib/routes";

export function NotFoundState() {
  return (
    <EmptyState
      as="h1"
      title="Page not found"
      description="That page does not exist. Try heading back to the questions."
      action={
        <Link
          to={routes.home}
          className="inline-flex items-center justify-center rounded-xs border border-accent bg-accent px-5 py-2.5 text-sm font-medium text-on-accent transition-colors hover:border-accent-hover hover:bg-accent-hover"
        >
          Back to questions
        </Link>
      }
    />
  );
}
