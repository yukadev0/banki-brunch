import { Form, Link, redirect, useActionData } from "react-router";
import type { Route } from "./+types/questions.new";
import { Button } from "~/components/ui/Button";
import { FieldError, Input, Textarea } from "~/components/ui/Input";
import { getSession } from "~/lib/auth.helper";
import { fieldErrors, questionSchema } from "~/lib/validation";
import { questionDeps } from "~/services/deps";
import { createQuestion } from "~/services/question.service";

export const meta = () => [{ title: "Ask a Question — Banki Brunch" }];

type ActionData = {
  errors: Record<string, string>;
  values: { title: string; body: string; tags: string };
};

export async function loader({ request, context }: Route.LoaderArgs) {
  const session = await getSession(context, request);
  if (!session) return redirect("/login?redirectTo=/questions/new");
  return null;
}

export async function action({ request, context }: Route.ActionArgs): Promise<ActionData | Response> {
  const session = await getSession(context, request);
  if (!session) return redirect("/login");

  const form = await request.formData();
  const title = String(form.get("title") ?? "");
  const body = String(form.get("body") ?? "");
  const tagsRaw = String(form.get("tags") ?? "");
  const tags = tagsRaw
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  const parsed = questionSchema.safeParse({ title, body, tags });
  if (!parsed.success) {
    return {
      errors: fieldErrors(parsed.error),
      values: { title, body, tags: tagsRaw },
    };
  }

  const result = await createQuestion(questionDeps(context), session.user, parsed.data);
  if (!result.ok) {
    return {
      errors: { form: result.error.message },
      values: { title, body, tags: tagsRaw },
    };
  }

  return redirect(`/questions/${result.value.id}`);
}

export default function NewQuestion() {
  const actionData = useActionData<typeof action>();
  const errors = actionData && "errors" in actionData ? actionData.errors : {};
  const values = actionData && "values" in actionData ? actionData.values : undefined;

  return (
    <div className="mx-auto max-w-2xl py-4">
      <Link
        to="/"
        className="text-xs font-medium text-[var(--color-muted)] hover:text-[var(--color-accent-hover)]"
      >
        ← Back to questions
      </Link>
      <h1 className="mt-4 font-display text-3xl font-bold">Ask a Question</h1>
      <p className="mt-1.5 text-sm text-[var(--color-muted)]">
        A clear title and a little context get you better answers.
      </p>

      <Form method="post" className="card-surface mt-6 space-y-5 p-6 sm:p-8">
        <div>
          <label htmlFor="title" className="mb-1.5 block text-sm font-medium">
            Title
          </label>
          <Input
            id="title"
            name="title"
            defaultValue={values?.title}
            placeholder="e.g. How do I migrate D1 data in a Worker?"
            invalid={Boolean(errors.title)}
            required
          />
          <FieldError message={errors.title} />
        </div>

        <div>
          <label htmlFor="body" className="mb-1.5 block text-sm font-medium">
            Details
          </label>
          <Textarea
            id="body"
            name="body"
            defaultValue={values?.body}
            placeholder="What have you tried, what did you expect, and what happened?"
            invalid={Boolean(errors.body)}
            required
          />
          <FieldError message={errors.body} />
        </div>

        <div>
          <label htmlFor="tags" className="mb-1.5 block text-sm font-medium">
            Tags <span className="font-normal text-[var(--color-muted)]">(comma-separated, up to 5)</span>
          </label>
          <Input
            id="tags"
            name="tags"
            defaultValue={values?.tags}
            placeholder="cloudflare, drizzle, typescript"
            invalid={Boolean(errors.tags)}
          />
          <FieldError message={errors.tags} />
        </div>

        {errors.form && (
          <p role="alert" className="text-sm text-[var(--color-danger)]">
            {errors.form}
          </p>
        )}

        <div className="flex items-center gap-3 pt-1">
          <Button type="submit">Publish question</Button>
          <Link to="/" className="text-sm font-medium text-[var(--color-muted)] hover:underline">
            Cancel
          </Link>
        </div>
      </Form>
    </div>
  );
}
