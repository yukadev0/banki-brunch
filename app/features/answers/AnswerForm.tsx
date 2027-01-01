import { Form, Link } from "react-router";
import { Button } from "~/components/ui/Button";
import { FieldError, Textarea } from "~/components/ui/Input";
import { routes, withSearch } from "~/lib/routes";
import { useUser } from "~/lib/user-context";

type AnswerFormProps = {
  questionId: string;
  errors: Record<string, string>;
  onSubmitAnswer: (form: HTMLFormElement) => void;
};

export function AnswerForm({
  questionId,
  errors,
  onSubmitAnswer,
}: AnswerFormProps) {
  const signedIn = Boolean(useUser());
  if (!signedIn) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-4 border-y border-line py-6">
        <p className="text-sm text-muted">
          Sign in to post an answer and join the conversation.
        </p>
        <Link
          to={withSearch(routes.login, { redirectTo: routes.questions.detail(questionId) })}
          className="inline-flex items-center justify-center rounded-xs border border-accent bg-accent px-4 py-2 text-sm font-medium text-on-accent transition-colors hover:border-accent-hover hover:bg-accent-hover"
        >
          Sign in to answer
        </Link>
      </div>
    );
  }

  return (
    <Form
      method="post"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmitAnswer(event.currentTarget);
      }}
      className="border-t-2 border-rule pt-5"
    >
      <input type="hidden" name="intent" value="create-answer" />
      <label
        htmlFor="answer-body"
        className="mb-2 block font-display text-lg font-semibold"
      >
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
      <div className="mt-4 flex justify-end">
        <Button type="submit">Post Answer</Button>
      </div>
    </Form>
  );
}
