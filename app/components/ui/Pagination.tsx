import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link } from "react-router";

type PaginationProps = {
  page: number;
  totalPages: number;
  hrefForPage: (page: number) => string;
};

export function Pagination({ page, totalPages, hrefForPage }: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label="Pagination"
      className="mt-6 flex items-center justify-between gap-4 border-t border-line pt-4 font-mono text-xs"
    >
      {page > 1 ? (
        <Link
          to={hrefForPage(page - 1)}
          rel="prev"
          className="inline-flex items-center gap-1.5 text-muted underline-offset-4 transition-colors hover:text-accent hover:underline"
        >
          <ArrowLeft size={14} strokeWidth={1.6} aria-hidden="true" className="shrink-0" />
          Previous
        </Link>
      ) : (
        <span className="inline-flex items-center gap-1.5 text-muted/50">
          <ArrowLeft size={14} strokeWidth={1.6} aria-hidden="true" className="shrink-0" />
          Previous
        </span>
      )}

      <p className="text-muted">
        Page <span className="text-fg">{page}</span> of{" "}
        <span className="text-fg">{totalPages}</span>
      </p>

      {page < totalPages ? (
        <Link
          to={hrefForPage(page + 1)}
          rel="next"
          className="inline-flex items-center gap-1.5 text-muted underline-offset-4 transition-colors hover:text-accent hover:underline"
        >
          Next
          <ArrowRight size={14} strokeWidth={1.6} aria-hidden="true" className="shrink-0" />
        </Link>
      ) : (
        <span className="inline-flex items-center gap-1.5 text-muted/50">
          Next
          <ArrowRight size={14} strokeWidth={1.6} aria-hidden="true" className="shrink-0" />
        </span>
      )}
    </nav>
  );
}
