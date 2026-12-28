import { Form } from "react-router";

export function SignOutButton() {
  return (
    <Form method="post" action="/logout">
      <button
        type="submit"
        className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] px-4 py-2 text-sm font-medium text-[var(--color-fg)] transition hover:bg-[var(--color-accent-soft)]"
      >
        Sign out
      </button>
    </Form>
  );
}
