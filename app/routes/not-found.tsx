import { EmptyState } from "~/components/ui/EmptyState";

export const meta = () => [{ title: "Not Found — Banki Brunch" }];

export default function NotFound() {
  return (
    <EmptyState
      title="Page not found"
      description="That page does not exist. Try heading back to the questions."
    />
  );
}
