import { Form, Link } from "react-router";
import { Button } from "~/components/ui/Button";
import { FieldError, Textarea } from "~/components/ui/Input";

type AnswerFormProps = {
  questionId: string;
  signedIn: boolean;
  errors: Record<string, string>;
};

export function AnswerForm({ questionId, signedIn, errors }: AnswerFormProps) {
  if (!signedIn) {
    return (
      <div className="card-surface flex flex-wrap items-center justify-between gap-3 p-5">
        <p className="text-sm text-[var(--color-muted)]">
          Sign in to post an answer and join the conversation.
        </p>
        <Link
          to={`/login?redirectTo=/questions/${questionId}`}
          className="inline-flex rounded-xl bg-[var(--color-accent)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--color-accent-hover)]"
        >
          Sign in to answer
        </Link>
      </div>
    );
  }

  return (
    <Form method="post" className="card-surface p-5 sm:p-6">
      <input type="hidden" name="intent" value="create-answer" />
      <label htmlFor="answer-body" className="mb-1.5 block text-sm font-medium">
        Your answer
      </label>
      <Textarea
        id="answer-body"
        name="body"
        placeholder="Share a clear, helpful answer..."
        invalid={Boolean(errors.body)}
        required
      />
      <FieldError message={errors.body} />
      <div className="mt-3 flex justify-end">
        <Button type="submit">Post Answer</Button>
      </div>
    </Form>
  );
}
