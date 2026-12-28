import { Form, Link, redirect, useActionData, useLoaderData } from "react-router";
import type { Route } from "./+types/questions.$id.edit";
import { Button } from "~/components/ui/Button";
import { getSession } from "~/lib/auth.helper";
import { errorResponse } from "~/lib/http";
import { canModify } from "~/lib/permissions";
import { questionSchema, fieldErrors } from "~/lib/validation";
import { questionDeps } from "~/services/deps";
import { getQuestion, updateQuestion } from "~/services/question.service";
import { QuestionFormFields } from "~/features/questions/QuestionFormFields";

export const meta = () => [{ title: "Edit Question — Banki Brunch" }];

export async function loader({ params, request, context }: Route.LoaderArgs) {
  const session = await getSession(context, request);
  const result = await getQuestion(questionDeps(context), params.id);
  if (!result.ok) throw errorResponse(result.error);
  if (!canModify(session?.user ?? null, result.value.authorId)) {
    throw new Response("You do not have permission to edit this question.", { status: 403 });
  }
  return {
    question: result.value,
    tags: result.value.tags.join(", "),
  };
}

export async function action({ params, request, context }: Route.ActionArgs) {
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
    return { errors: fieldErrors(parsed.error), values: { title, body, tags: tagsRaw } };
  }

  const result = await updateQuestion(questionDeps(context), session.user, params.id, {
    title: parsed.data.title,
    body: parsed.data.body,
    tagNames: parsed.data.tags,
  });
  if (!result.ok) throw errorResponse(result.error);
  return redirect(`/questions/${params.id}`);
}

export default function EditQuestion() {
  const { question, tags } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const errors = actionData?.errors ?? {};
  const values = actionData?.values;

  return (
    <div className="mx-auto max-w-2xl py-4">
      <Link
        to={`/questions/${question.id}`}
        className="text-xs font-medium text-[var(--color-muted)] hover:text-[var(--color-accent-hover)]"
      >
        ← Back to question
      </Link>
      <h1 className="mt-4 font-display text-3xl font-bold">Edit Question</h1>

      <Form method="post" className="card-surface mt-6 space-y-5 p-6 sm:p-8">
        <QuestionFormFields
          values={{
            title: values?.title ?? question.title,
            body: values?.body ?? question.body,
            tags: values?.tags ?? tags,
          }}
          errors={errors}
        />
        <div className="flex items-center gap-3">
          <Button type="submit">Save changes</Button>
          <Link to={`/questions/${question.id}`} className="text-sm text-[var(--color-muted)] hover:underline">
            Cancel
          </Link>
        </div>
      </Form>
    </div>
  );
}
