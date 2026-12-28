import { Form } from "react-router";

export function SignOutButton() {
  return (
    <Form method="post" action="/logout">
      <button
        type="submit"
        className="rounded-xl border border-line bg-surface px-4 py-2 text-sm font-medium text-fg transition hover:bg-accent-soft"
      >
        Sign out
      </button>
    </Form>
  );
}
