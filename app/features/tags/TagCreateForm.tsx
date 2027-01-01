import { Form } from "react-router";
import { Button } from "~/components/ui/Button";
import { FieldError, Input, Textarea } from "~/components/ui/Input";
import { routes } from "~/lib/routes";

type TagCreateFormProps = {
  errors: Record<string, string>;
  values?: { name: string; description: string };
};

export function TagCreateForm({ errors, values }: TagCreateFormProps) {
  // Remount on actionData change so error submissions keep input and a
  // successful create (redirect) resets the fields cleanly.
  const formKey = JSON.stringify(values ?? {});

  return (
    <section
      aria-labelledby="create-tag-heading"
      className="mt-6 border-b border-line pb-6"
    >
      <h2
        id="create-tag-heading"
        className="font-display text-xl font-semibold tracking-tight"
      >
        New tag
      </h2>
      <p className="mt-1 text-sm text-muted">
        Add a topic for questions to use. The slug is generated from the name.
      </p>

      <Form
        key={formKey}
        method="post"
        action={routes.tags.index}
        className="mt-4 space-y-4"
      >
        <input type="hidden" name="intent" value="create-tag" />

        <div>
          <label htmlFor="tag-name" className="mb-2 block text-sm font-medium">
            Name
          </label>
          <Input
            id="tag-name"
            name="name"
            defaultValue={values?.name ?? ""}
            placeholder="e.g. cloudflare-workers"
            maxLength={40}
            invalid={Boolean(errors.name)}
            required
          />
          <FieldError message={errors.name} />
        </div>

        <div>
          <label
            htmlFor="tag-description"
            className="mb-2 block text-sm font-medium"
          >
            Description{" "}
            <span className="font-mono text-xs font-normal text-muted">
              (optional)
            </span>
          </label>
          <Textarea
            id="tag-description"
            name="description"
            defaultValue={values?.description ?? ""}
            placeholder="Short summary shown on the tag card."
            maxLength={240}
            rows={2}
            invalid={Boolean(errors.description)}
            className="min-h-16"
          />
          <FieldError message={errors.description} />
        </div>

        {errors.form && (
          <p role="alert" className="text-sm text-danger">
            {errors.form}
          </p>
        )}

        <Button type="submit">Create tag</Button>
      </Form>
    </section>
  );
}
