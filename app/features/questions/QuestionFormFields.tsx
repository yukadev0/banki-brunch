import { FieldError, Input, Textarea } from "~/components/ui/Input";

export type QuestionFormValues = {
  title: string;
  body: string;
  tags: string[];
};

export type AvailableTagOption = {
  slug: string;
  name: string;
};

type QuestionFormFieldsProps = {
  values?: Partial<QuestionFormValues>;
  errors: Record<string, string>;
  availableTags: AvailableTagOption[];
};

export function QuestionFormFields({
  values,
  errors,
  availableTags,
}: QuestionFormFieldsProps) {
  const selectedSlugs = new Set(values?.tags ?? []);

  return (
    <>
      <div>
        <label htmlFor="title" className="mb-2 block text-sm font-medium">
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
        <label htmlFor="body" className="mb-2 block text-sm font-medium">
          Details
        </label>
        <Textarea
          id="body"
          name="body"
          defaultValue={values?.body}
          placeholder="What have you tried, what did you expect, and what happened?"
          invalid={Boolean(errors.body)}
          required
          className="min-h-44"
        />
        <FieldError message={errors.body} />
      </div>

      <div>
        <p id="tags-label" className="mb-2 block text-sm font-medium">
          Tags{" "}
          <span className="font-mono text-xs font-normal text-muted">
            (select from existing tags, up to 5)
          </span>
        </p>
        {availableTags.length === 0 ? (
          <p className="text-xs text-muted">No tags are available yet.</p>
        ) : (
          <div role="group" aria-labelledby="tags-label" className="flex flex-wrap gap-2">
            {availableTags.map((tag) => (
              <label
                key={tag.slug}
                className="flex cursor-pointer select-none items-center gap-2 rounded-xs border border-line bg-surface px-3 py-1.5 text-sm text-muted transition-colors hover:border-accent/60 has-checked:border-accent has-checked:bg-accent-soft has-checked:text-fg"
              >
                <input
                  type="checkbox"
                  name="tags"
                  value={tag.slug}
                  defaultChecked={selectedSlugs.has(tag.slug)}
                  className="size-3.5 accent-accent"
                />
                <span className="font-mono text-xs">{tag.name}</span>
              </label>
            ))}
          </div>
        )}
        <FieldError message={errors.tags} />
      </div>

      {errors.form && (
        <p role="alert" className="text-sm text-danger">
          {errors.form}
        </p>
      )}
    </>
  );
}
