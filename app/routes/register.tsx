import { Form, Link, redirect, useActionData } from "react-router";
import type { Route } from "./+types/register";
import { Button } from "~/components/ui/Button";
import { FieldError, Input } from "~/components/ui/Input";
import { createAuth } from "~/lib/auth.server";
import { fieldErrors, signUpSchema } from "~/lib/validation";

export const meta = () => [{ title: "Create an account — Banki Brunch" }];

export async function action({ request, context }: Route.ActionArgs) {
  const form = await request.formData();
  const parsed = signUpSchema.safeParse({
    name: form.get("name"),
    email: form.get("email"),
    password: form.get("password"),
  });

  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error), message: null };
  }

  const auth = createAuth(context.cloudflare.env);
  const response = await auth.api.signUpEmail({
    body: parsed.data,
    asResponse: true,
  });

  if (!response.ok) {
    const message =
      response.status === 409
        ? "An account with this email already exists."
        : "Could not create your account. Please try again.";
    return { errors: {} as Record<string, string>, message };
  }

  return redirect("/", { headers: response.headers });
}

export default function Register() {
  const actionData = useActionData<typeof action>();
  const errors = actionData?.errors ?? {};

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="card-surface p-7 sm:p-9">
        <h1 className="font-display text-2xl font-bold">Join Banki Brunch</h1>
        <p className="mt-1.5 text-sm text-[var(--color-muted)]">
          Pull up a chair. Ask what you are stuck on and help someone else out.
        </p>

        <Form method="post" className="mt-6 space-y-4">
          <div>
            <label htmlFor="name" className="mb-1.5 block text-sm font-medium">
              Name
            </label>
            <Input
              id="name"
              name="name"
              autoComplete="name"
              placeholder="Your name"
              invalid={Boolean(errors.name)}
              required
            />
            <FieldError message={errors.name} />
          </div>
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
              autoComplete="new-password"
              placeholder="At least 8 characters"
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
            Create account
          </Button>
        </Form>

        <p className="mt-6 text-center text-sm text-[var(--color-muted)]">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-semibold text-[var(--color-accent-hover)] hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
