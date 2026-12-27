import { Form, useActionData, useLoaderData } from "react-router";
import type { Route } from "./+types/login";
import { Button } from "~/components/ui/Button";
import { createAuth } from "~/lib/auth.server";
import { safeRedirectPath } from "~/lib/http";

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

function DiscordIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028ZM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418Zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418Z" />
    </svg>
  );
}

export default function Login() {
  const { redirectTo } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="card-surface p-7 sm:p-9">
        <h1 className="font-display text-2xl font-bold">Welcome to Banki Brunch</h1>
        <p className="mt-1.5 text-sm text-[var(--color-muted)]">
          Sign in with Discord to ask questions, answer others and vote. No password needed.
        </p>

        <Form method="post" className="mt-6">
          <input type="hidden" name="redirectTo" value={redirectTo} />
          <Button type="submit" className="w-full gap-2.5 bg-[#5865F2] hover:bg-[#4752C4]">
            <DiscordIcon />
            Continue with Discord
          </Button>
        </Form>

        {actionData?.message && (
          <p role="alert" className="mt-4 text-sm text-[var(--color-danger)]">
            {actionData.message}
          </p>
        )}

        <p className="mt-6 text-center text-xs leading-relaxed text-[var(--color-muted)]">
          We only use your Discord account to identify you. Your Discord credentials are never
          shared with Banki Brunch.
        </p>
      </div>
    </div>
  );
}
