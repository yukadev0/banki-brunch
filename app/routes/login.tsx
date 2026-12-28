import { useActionData, useLoaderData } from "react-router";
import type { Route } from "./+types/login";
import { createAuth } from "~/lib/auth.server";
import { safeRedirectPath } from "~/lib/http";
import { LoginCard } from "~/features/auth/LoginCard";

export const meta = () => [{ title: "Sign in — Banki Brunch" }];

export async function loader({ request }: Route.LoaderArgs) {
  const redirectTo = safeRedirectPath(new URL(request.url).searchParams.get("redirectTo"));
  return { redirectTo };
}

export async function action({ request, context }: Route.ActionArgs) {
  const form = await request.formData();
  const auth = createAuth(context.cloudflare.env);

  try {
    const response = await auth.api.signInSocial({
      body: {
        provider: "discord",
        callbackURL: safeRedirectPath(String(form.get("redirectTo") ?? "/")),
      },
      asResponse: true,
    });
    const location = response.headers.get("Location");
    if (!response.ok || !location?.startsWith("https://discord.com/")) {
      return { message: "Could not start Discord sign-in. Please try again." };
    }
    // Better Auth returns 200 with the authorize URL in Location; browsers only
    // follow Location on 3xx, so forward its headers (including OAuth state cookie).
    return new Response(null, { status: 302, headers: response.headers });
  } catch {
    return { message: "Discord sign-in is not configured yet. Please try again later." };
  }
}

export default function Login() {
  const { redirectTo } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  return <LoginCard redirectTo={redirectTo} message={actionData?.message} />;
}
