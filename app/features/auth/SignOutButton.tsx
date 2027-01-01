import { Form } from "react-router";
import { routes } from "~/lib/routes";

export function SignOutButton() {
  return (
    <Form method="post" action={routes.logout}>
      <button
        type="submit"
        className="rounded-xs border border-line bg-transparent px-4 py-2 text-sm font-medium text-fg transition-colors hover:border-fg"
      >
        Sign out
      </button>
    </Form>
  );
}
