import { Form, Link, redirect, useActionData } from "react-router";
import { Button } from "~/components/ui/Button";
import { QuestionFormFields } from "~/features/questions/QuestionFormFields";
import { getSession } from "~/lib/auth.helper";
import { fieldErrors, questionSchema } from "~/lib/validation";
import { questionDeps } from "~/services/deps";
import { createQuestion } from "~/services/question.service";
import type { Route } from "./+types/new";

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

export async function action({
  request,
  context,
}: Route.ActionArgs): Promise<ActionData | Response> {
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

  const result = await createQuestion(
    questionDeps(context),
    session.user,
    parsed.data,
  );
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
  const values =
    actionData && "values" in actionData ? actionData.values : undefined;

  return (
    <div className="mx-auto max-w-2xl py-4">
      <Link
        to="/"
        className="font-mono text-xs text-muted underline-offset-4 hover:text-accent hover:underline"
      >
        ← Back to questions
      </Link>
      <div className="mt-4 border-b border-rule pb-5">
        <h1 className="font-display text-4xl font-semibold tracking-tight">
          Ask a Question
        </h1>
        <p className="mt-2 text-sm text-muted">
          A clear title and a little context get you better answers.
        </p>
      </div>

      <Form method="post" className="mt-6 space-y-6">
        <QuestionFormFields values={values} errors={errors} />
        <div className="flex items-center gap-4 border-t border-line pt-5">
          <Button type="submit">Publish question</Button>
          <Link
            to="/"
            className="text-sm text-muted underline-offset-4 hover:text-fg hover:underline"
          >
            Cancel
          </Link>
        </div>
      </Form>
    </div>
  );
}
