import { assertCanModify, assertSignedIn, type Actor } from "~/lib/permissions";
import { AppError, err, ok, type Result } from "~/lib/result";
import { questionSchema, questionTagsSchema } from "~/lib/validation";
import type { QuestionRepository } from "~/repositories/question/repository";
import type {
  ListQuestionsOptions,
  QuestionDetail,
  QuestionListItem,
  UpdateQuestionInput,
} from "~/repositories/question/types";
import type { TagRepository } from "~/repositories/tag/repository";

export type QuestionServiceDeps = {
  questions: Pick<
    QuestionRepository,
    | "findMany"
    | "findById"
    | "create"
    | "update"
    | "delete"
    | "setSolvedAnswer"
    | "getAnswerIdsForQuestion"
  >;
};

export type QuestionTagDeps = QuestionServiceDeps & {
  tags: Pick<TagRepository, "findBySlugs">;
};

export type CreateQuestionCommand = {
  title: unknown;
  body: unknown;
  tags?: unknown;
};

function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  return new AppError("Something went wrong. Please try again.", "INTERNAL", 500);
}

function normalizeSlugs(slugs: string[]): string[] {
  return [...new Set(slugs.map((s) => s.trim().toLowerCase()).filter(Boolean))];
}

async function resolveExistingTagSlugs(
  deps: QuestionTagDeps,
  tagSlugs: string[],
): Promise<Result<string[]>> {
  const unique = normalizeSlugs(tagSlugs);
  if (unique.length === 0) return ok([]);
  const found = await deps.tags.findBySlugs(unique);
  const known = new Set(found.map((t) => t.slug));
  if (unique.some((slug) => !known.has(slug))) {
    return err(new AppError("Only existing tags can be selected.", "VALIDATION", 400));
  }
  return ok(unique);
}

export async function listQuestions(
  deps: QuestionServiceDeps,
  options: ListQuestionsOptions = {},
): Promise<Result<QuestionListItem[]>> {
  try {
    return ok(await deps.questions.findMany(options));
  } catch (error) {
    return err(toAppError(error));
  }
}

export async function getQuestion(
  deps: QuestionServiceDeps,
  id: string,
): Promise<Result<QuestionDetail>> {
  try {
    const question = await deps.questions.findById(id);
    if (!question) return err(new AppError("Question not found.", "NOT_FOUND", 404));
    return ok(question);
  } catch (error) {
    return err(toAppError(error));
  }
}

export async function createQuestion(
  deps: QuestionTagDeps,
  actor: Actor | null | undefined,
  command: CreateQuestionCommand,
): Promise<Result<{ id: string }>> {
  try {
    assertSignedIn(actor);
    const parsed = questionSchema.safeParse({
      title: command.title,
      body: command.body,
      tags: command.tags ?? [],
    });
    if (!parsed.success) {
      return err(new AppError(parsed.error.issues[0]?.message ?? "Invalid question.", "VALIDATION", 400));
    }

    const tagSlugs = await resolveExistingTagSlugs(deps, parsed.data.tags);
    if (!tagSlugs.ok) return tagSlugs;

    const id = await deps.questions.create({
      authorId: actor.id,
      title: parsed.data.title,
      body: parsed.data.body,
      tagSlugs: tagSlugs.value,
    });
    return ok({ id });
  } catch (error) {
    return err(toAppError(error));
  }
}

export async function updateQuestion(
  deps: QuestionTagDeps,
  actor: Actor | null | undefined,
  id: string,
  command: UpdateQuestionInput,
): Promise<Result<{ id: string }>> {
  try {
    assertSignedIn(actor);
    const existing = await deps.questions.findById(id);
    if (!existing) return err(new AppError("Question not found.", "NOT_FOUND", 404));
    assertCanModify(actor, existing.authorId);

    let tagSlugs: string[] | undefined;
    if (command.tagSlugs !== undefined) {
      const parsedTags = questionTagsSchema.safeParse(command.tagSlugs);
      if (!parsedTags.success) {
        return err(
          new AppError(parsedTags.error.issues[0]?.message ?? "Invalid tags.", "VALIDATION", 400),
        );
      }
      const resolved = await resolveExistingTagSlugs(deps, parsedTags.data);
      if (!resolved.ok) return resolved;
      tagSlugs = resolved.value;
    }

    await deps.questions.update(id, { title: command.title, body: command.body, tagSlugs });
    return ok({ id });
  } catch (error) {
    return err(toAppError(error));
  }
}

export async function deleteQuestion(
  deps: QuestionServiceDeps,
  actor: Actor | null | undefined,
  id: string,
): Promise<Result<{ id: string }>> {
  try {
    assertSignedIn(actor);
    const existing = await deps.questions.findById(id);
    if (!existing) return err(new AppError("Question not found.", "NOT_FOUND", 404));
    assertCanModify(actor, existing.authorId);

    await deps.questions.delete(id);
    return ok({ id });
  } catch (error) {
    return err(toAppError(error));
  }
}

export async function markQuestionSolved(
  deps: QuestionServiceDeps,
  actor: Actor | null | undefined,
  id: string,
  answerId: string | null,
): Promise<Result<{ id: string }>> {
  try {
    assertSignedIn(actor);
    const existing = await deps.questions.findById(id);
    if (!existing) return err(new AppError("Question not found.", "NOT_FOUND", 404));
    assertCanModify(actor, existing.authorId);

    if (answerId) {
      const answerIds = await deps.questions.getAnswerIdsForQuestion(id);
      if (!answerIds.includes(answerId)) {
        return err(new AppError("That answer does not belong to this question.", "VALIDATION", 400));
      }
    }

    await deps.questions.setSolvedAnswer(id, answerId);
    return ok({ id });
  } catch (error) {
    return err(toAppError(error));
  }
}
