import { FieldError, Input, Textarea } from "~/components/ui/Input";
import { TagPicker } from "~/features/tags/TagPicker";
import type { TagOption } from "~/lib/tag-options";

export type QuestionFormValues = {
  title: string;
  body: string;
  tags: string[];
};

export type AvailableTagOption = TagOption;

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
  const selectedSlugs = values?.tags ?? [];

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
        <label htmlFor="tags-input" className="mb-2 block text-sm font-medium">
          Tags{" "}
          <span className="font-mono text-xs font-normal text-muted">
            (search existing tags, up to 5)
          </span>
        </label>
        <TagPicker
          id="tags-input"
          availableTags={availableTags}
          defaultSelectedSlugs={selectedSlugs}
          maxTags={5}
          invalid={Boolean(errors.tags)}
        />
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
