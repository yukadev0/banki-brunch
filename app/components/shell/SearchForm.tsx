import { Search } from "lucide-react";
import { Form } from "react-router";
import { routes } from "~/lib/routes";

type SearchFormProps = {
  variant: "header" | "menu";
  onSubmit?: () => void;
};

export function SearchForm({ variant, onSubmit }: SearchFormProps) {
  const isHeader = variant === "header";

  return (
    <Form
      method="get"
      action={routes.home}
      role="search"
      onSubmit={onSubmit}
      className={isHeader ? "hidden lg:block" : undefined}
    >
      <label className="relative block">
        <span className="sr-only">Search questions</span>
        <Search
          size={14}
          strokeWidth={1.75}
          aria-hidden="true"
          className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted"
        />
        <input
          type="search"
          name="q"
          placeholder={isHeader ? "Search..." : "Search questions..."}
          className={
            isHeader
              ? "rounded-xs border border-line bg-surface py-1.5 pl-8 pr-2.5 text-xs text-fg placeholder:text-muted focus:border-accent"
              : "w-full rounded-xs border border-line bg-bg py-2 pl-8 pr-3 text-xs text-fg placeholder:text-muted focus:border-accent"
          }
        />
      </label>
    </Form>
  );
}
