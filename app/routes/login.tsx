import { Form, Link, redirect, useActionData } from "react-router";
import type { Route } from "./+types/login";
import { Button } from "~/components/ui/Button";
import { FieldError, Input } from "~/components/ui/Input";
import { createAuth } from "~/lib/auth.server";
import { fieldErrors, signInSchema } from "~/lib/validation";

export const meta = () => [{ title: "Sign in — Banki Brunch" }];

function safeRedirect(to: string): string {
  return to.startsWith("/") && !to.startsWith("//") ? to : "/";
}

export async function action({ request, context }: Route.ActionArgs) {
  const form = await request.formData();
  const parsed = signInSchema.safeParse({
    email: form.get("email"),
    password: form.get("password"),
  });

  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error), message: null };
  }

  const auth = createAuth(context.cloudflare.env);
  const response = await auth.api.signInEmail({
    body: parsed.data,
    asResponse: true,
  });

  if (!response.ok) {
    return { errors: {} as Record<string, string>, message: "Invalid email or password." };
  }

  const redirectTo = safeRedirect(String(form.get("redirectTo") ?? "/"));
  return redirect(redirectTo, { headers: response.headers });
}

export default function Login() {
  const actionData = useActionData<typeof action>();
  const errors = actionData?.errors ?? {};

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="card-surface p-7 sm:p-9">
        <h1 className="font-display text-2xl font-bold">Welcome back</h1>
        <p className="mt-1.5 text-sm text-[var(--color-muted)]">
          Sign in to ask questions, answer others and vote.
        </p>

        <Form method="post" className="mt-6 space-y-4">
          <input type="hidden" name="redirectTo" value="/" />
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium">
              Email
            </label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              invalid={Boolean(errors.email)}
              required
            />
            <FieldError message={errors.email} />
          </div>
          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium">
              Password
            </label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              invalid={Boolean(errors.password)}
              required
            />
            <FieldError message={errors.password} />
          </div>

          {actionData?.message && (
            <p role="alert" className="text-sm text-[var(--color-danger)]">
              {actionData.message}
            </p>
          )}

          <Button type="submit" className="w-full">
            Sign in
          </Button>
        </Form>

        <p className="mt-6 text-center text-sm text-[var(--color-muted)]">
          New to Banki Brunch?{" "}
          <Link
            to="/register"
            className="font-semibold text-[var(--color-accent-hover)] hover:underline"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
