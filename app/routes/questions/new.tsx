import { ArrowLeft } from "lucide-react";
import { Form, Link, redirect } from "react-router";
import { Button } from "~/components/ui/Button";
import { QuestionFormFields } from "~/features/questions/QuestionFormFields";
import { getSession } from "~/lib/auth.helper";
import { routes, withSearch } from "~/lib/routes";
import { fieldErrors, questionSchema } from "~/lib/validation";
import { TagRepository } from "~/repositories/tag/repository";
import { questionDeps } from "~/services/deps";
import { createQuestion } from "~/services/question.service";
import type { Route } from "./+types/new";

export const meta = () => [{ title: "Ask a Question — Banki Brunch" }];

type ActionData = {
  errors: Record<string, string>;
  values: { title: string; body: string; tags: string[] };
};

export async function loader({ request, context }: Route.LoaderArgs) {
  const session = await getSession(context, request);
  if (!session) return redirect(withSearch(routes.login, { redirectTo: routes.questions.new }));
  const availableTags = await new TagRepository(context.db).findAll();
  return { availableTags };
}

export async function action({
  request,
  context,
}: Route.ActionArgs): Promise<ActionData | Response> {
  const session = await getSession(context, request);
  if (!session) return redirect(routes.login);

  const form = await request.formData();
  const title = String(form.get("title") ?? "");
  const body = String(form.get("body") ?? "");
  const tags = form
    .getAll("tags")
    .map((value) => String(value).trim())
    .filter(Boolean);

  const parsed = questionSchema.safeParse({ title, body, tags });
  if (!parsed.success) {
    return {
      errors: fieldErrors(parsed.error),
      values: { title, body, tags },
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
      values: { title, body, tags },
    };
  }

  return redirect(routes.questions.detail(result.value.id));
}

export default function NewQuestion({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const errors = actionData && "errors" in actionData ? actionData.errors : {};
  const values =
    actionData && "values" in actionData ? actionData.values : undefined;

  return (
    <div className="mx-auto max-w-2xl py-4">
      <Link
        to={routes.home}
        className="inline-flex items-center gap-1.5 font-mono text-xs text-muted underline-offset-4 hover:text-accent hover:underline"
      >
        <ArrowLeft size={14} strokeWidth={1.6} aria-hidden="true" className="shrink-0" />
        Back to questions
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
        <QuestionFormFields
          values={values}
          errors={errors}
          availableTags={loaderData.availableTags}
        />
        <div className="flex items-center gap-4 border-t border-line pt-5">
          <Button type="submit">Publish question</Button>
          <Link
            to={routes.home}
            className="text-sm text-muted underline-offset-4 hover:text-fg hover:underline"
          >
            Cancel
          </Link>
        </div>
      </Form>
    </div>
  );
}
