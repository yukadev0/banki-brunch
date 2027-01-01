import { ArrowLeft } from "lucide-react";
import { Form, Link, redirect } from "react-router";
import { Button } from "~/components/ui/Button";
import { QuestionFormFields } from "~/features/questions/QuestionFormFields";
import { getSession } from "~/lib/auth.helper";
import { errorResponse } from "~/lib/http";
import { canModify } from "~/lib/permissions";
import { AppError } from "~/lib/result";
import { routes } from "~/lib/routes";
import { fieldErrors, questionSchema } from "~/lib/validation";
import { TagRepository } from "~/repositories/tag/repository";
import { questionDeps } from "~/services/deps";
import { getQuestion, updateQuestion } from "~/services/question.service";
import type { Route } from "./+types/$id.edit";

export const meta = () => [{ title: "Edit Question — Banki Brunch" }];

export async function loader({ params, request, context }: Route.LoaderArgs) {
  const session = await getSession(context, request);
  const [result, availableTags] = await Promise.all([
    getQuestion(questionDeps(context), params.id),
    new TagRepository(context.db).findAll(),
  ]);
  if (!result.ok) throw errorResponse(result.error);
  if (!canModify(session?.user ?? null, result.value.authorId)) {
    throw new Response("You do not have permission to edit this question.", {
      status: 403,
    });
  }
  const tagNames = new Set(result.value.tags);
  return {
    question: result.value,
    tags: availableTags
      .filter((tag) => tagNames.has(tag.name))
      .map((tag) => tag.slug),
    availableTags,
  };
}

export async function action({ params, request, context }: Route.ActionArgs) {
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

  const result = await updateQuestion(
    questionDeps(context),
    session.user,
    params.id,
    {
      title: parsed.data.title,
      body: parsed.data.body,
      tagSlugs: parsed.data.tags,
    },
  );
  if (!result.ok) {
    if (result.error instanceof AppError && result.error.status === 400) {
      return {
        errors: { form: result.error.message },
        values: { title, body, tags },
      };
    }
    throw errorResponse(result.error);
  }
  return redirect(routes.questions.detail(params.id));
}

export default function EditQuestion({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { question, tags, availableTags } = loaderData;
  const errors = actionData?.errors ?? {};
  const values = actionData?.values;

  return (
    <div className="mx-auto max-w-2xl py-4">
      <Link
        to={routes.questions.detail(question.id)}
        className="inline-flex items-center gap-1.5 font-mono text-xs text-muted underline-offset-4 hover:text-accent hover:underline"
      >
        <ArrowLeft size={14} strokeWidth={1.6} aria-hidden="true" className="shrink-0" />
        Back to question
      </Link>
      <h1 className="mt-4 border-b border-rule pb-5 font-display text-4xl font-semibold tracking-tight">
        Edit Question
      </h1>

      <Form method="post" className="mt-6 space-y-6">
        <QuestionFormFields
          values={{
            title: values?.title ?? question.title,
            body: values?.body ?? question.body,
            tags: values?.tags ?? tags,
          }}
          errors={errors}
          availableTags={availableTags}
        />
        <div className="flex items-center gap-4 border-t border-line pt-5">
          <Button type="submit">Save changes</Button>
          <Link
            to={routes.questions.detail(question.id)}
            className="text-sm text-muted underline-offset-4 hover:text-fg hover:underline"
          >
            Cancel
          </Link>
        </div>
      </Form>
    </div>
  );
}
