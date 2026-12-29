import {
  Form,
  Link,
  redirect,
  useActionData,
  useLoaderData,
} from "react-router";
import { Button } from "~/components/ui/Button";
import { QuestionFormFields } from "~/features/questions/QuestionFormFields";
import { getSession } from "~/lib/auth.helper";
import { errorResponse } from "~/lib/http";
import { canModify } from "~/lib/permissions";
import { fieldErrors, questionSchema } from "~/lib/validation";
import { questionDeps } from "~/services/deps";
import { getQuestion, updateQuestion } from "~/services/question.service";
import type { Route } from "./+types/$id.edit";

export const meta = () => [{ title: "Edit Question — Banki Brunch" }];

export async function loader({ params, request, context }: Route.LoaderArgs) {
  const session = await getSession(context, request);
  const result = await getQuestion(questionDeps(context), params.id);
  if (!result.ok) throw errorResponse(result.error);
  if (!canModify(session?.user ?? null, result.value.authorId)) {
    throw new Response("You do not have permission to edit this question.", {
      status: 403,
    });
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
    return {
      errors: fieldErrors(parsed.error),
      values: { title, body, tags: tagsRaw },
    };
  }

  const result = await updateQuestion(
    questionDeps(context),
    session.user,
    params.id,
    {
      title: parsed.data.title,
      body: parsed.data.body,
      tagNames: parsed.data.tags,
    },
  );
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
        className="font-mono text-xs text-muted underline-offset-4 hover:text-accent hover:underline"
      >
        ← Back to question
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
        />
        <div className="flex items-center gap-4 border-t border-line pt-5">
          <Button type="submit">Save changes</Button>
          <Link
            to={`/questions/${question.id}`}
            className="text-sm text-muted underline-offset-4 hover:text-fg hover:underline"
          >
            Cancel
          </Link>
        </div>
      </Form>
    </div>
  );
}
