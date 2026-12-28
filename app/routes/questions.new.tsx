import { Form, Link, redirect, useActionData } from "react-router";
import type { Route } from "./+types/questions.new";
import { Button } from "~/components/ui/Button";
import { getSession } from "~/lib/auth.helper";
import { fieldErrors, questionSchema } from "~/lib/validation";
import { questionDeps } from "~/services/deps";
import { createQuestion } from "~/services/question.service";
import { QuestionFormFields } from "~/features/questions/QuestionFormFields";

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
        <QuestionFormFields values={values} errors={errors} />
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
