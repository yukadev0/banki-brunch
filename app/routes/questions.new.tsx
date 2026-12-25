import { EmptyState } from "~/components/ui/EmptyState";

export const meta = () => [{ title: "Ask a Question — Banki Brunch" }];

export default function NewQuestion() {
  return (
    <EmptyState
      title="Ask a Question"
      description="The question form is coming next. This screen is part of the Week 1 core Q&A slice."
    />
  );
}
