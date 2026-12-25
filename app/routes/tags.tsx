import { EmptyState } from "~/components/ui/EmptyState";

export const meta = () => [{ title: "Tags — Banki Brunch" }];

export default function Tags() {
  return (
    <EmptyState
      title="Tags"
      description="Tag browsing and filtered question lists are coming in Week 2."
    />
  );
}
