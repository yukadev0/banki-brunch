import { Form } from "react-router";

export function SignOutButton() {
  return (
    <Form method="post" action="/logout">
      <button
        type="submit"
        className="rounded-xs border border-line bg-transparent px-4 py-2 text-sm font-medium text-fg transition-colors hover:border-fg"
      >
        Sign out
      </button>
    </Form>
  );
}
