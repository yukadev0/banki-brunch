import { EmptyState } from "~/components/ui/EmptyState";

export const meta = () => [{ title: "Brunch Room — Banki Brunch" }];

export default function BrunchRoom() {
  return (
    <EmptyState
      title="Brunch Room"
      description="Live questions, hints and participants are coming in Week 2."
    />
  );
}
