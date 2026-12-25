import { z } from "zod";

export const emailSchema = z.email("Enter a valid email address.");
export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128, "Password is too long.");

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password."),
});

export const signUpSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(60),
  email: emailSchema,
  password: passwordSchema,
});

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
  tags: z.array(z.string().trim().min(1).max(32)).max(5).default([]),
});

export const answerSchema = z.object({
  body: z
    .string()
    .trim()
    .min(10, "Answer must be at least 10 characters.")
    .max(10_000, "Answer is too long."),
});

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!result[key]) result[key] = issue.message;
  }
  return result;
}
