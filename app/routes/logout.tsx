import { redirect } from "react-router";
import type { Route } from "./+types/logout";
import { createAuth } from "~/lib/auth.server";

export async function action({ request, context }: Route.ActionArgs) {
  const auth = createAuth(context.cloudflare.env);
  const response = await auth.api.signOut({
    headers: request.headers,
    asResponse: true,
  });
  return redirect("/", { headers: response.headers });
}
