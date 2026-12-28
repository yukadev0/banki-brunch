import { FieldError, Input, Textarea } from "~/components/ui/Input";

export type QuestionFormValues = {
  title: string;
  body: string;
  tags: string;
};

type QuestionFormFieldsProps = {
  values?: Partial<QuestionFormValues>;
  errors: Record<string, string>;
};

export function QuestionFormFields({ values, errors }: QuestionFormFieldsProps) {
  return (
    <>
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
    </>
  );
}
