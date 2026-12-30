import { z } from "zod";

export const questionTagsSchema = z
  .array(z.string().trim().min(1).max(40))
  .max(5, "Select up to 5 tags.")
  .default([]);

export const questionSchema = z.object({
  title: z
    .string()
    .trim()
    .min(10, "Title must be at least 10 characters.")
    .max(160, "Title must be 160 characters or fewer."),
  body: z
    .string()
    .trim()
    .min(20, "Add a bit more context (at least 20 characters).")
    .max(10_000, "Body is too long."),
  tags: questionTagsSchema,
});

export const tagSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Tag name is required.")
    .max(40, "Tag name must be 40 characters or fewer."),
  description: z
    .string()
    .trim()
    .max(240, "Description must be 240 characters or fewer.")
    .optional(),
});

export const answerSchema = z.object({
  body: z
    .string()
    .trim()
    .min(10, "Answer must be at least 10 characters.")
    .max(10_000, "Answer is too long."),
});

export const roomQuestionSchema = z.object({
  body: z
    .string()
    .trim()
    .min(10, "Question must be at least 10 characters.")
    .max(2_000, "Question is too long."),
});

export const roomHintSchema = z.object({
  body: z
    .string()
    .trim()
    .min(4, "Hint must be at least 4 characters.")
    .max(1_000, "Hint is too long."),
});

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!result[key]) result[key] = issue.message;
  }
  return result;
}
