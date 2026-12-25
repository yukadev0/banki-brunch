import { assertCanModify, assertSignedIn, type Actor } from "~/lib/permissions";
import { AppError, err, ok, type Result } from "~/lib/result";
import { answerSchema } from "~/lib/validation";
import type { AnswerRepository } from "~/repositories/answer/repository";
import type { QuestionRepository } from "~/repositories/question/repository";

export type AnswerServiceDeps = {
  answers: Pick<AnswerRepository, "findById" | "create" | "update" | "delete">;
  questions: Pick<QuestionRepository, "findById" | "setSolvedAnswer" | "getAnswerIdsForQuestion">;
};

function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  return new AppError("Something went wrong. Please try again.", "INTERNAL", 500);
}

export async function createAnswer(
  deps: AnswerServiceDeps,
  actor: Actor | null | undefined,
  questionId: string,
  body: unknown,
): Promise<Result<{ id: string }>> {
  try {
    assertSignedIn(actor);
    const parsed = answerSchema.safeParse({ body });
    if (!parsed.success) {
      return err(new AppError(parsed.error.issues[0]?.message ?? "Invalid answer.", "VALIDATION", 400));
    }
    const question = await deps.questions.findById(questionId);
    if (!question) return err(new AppError("Question not found.", "NOT_FOUND", 404));

    const id = await deps.answers.create({ questionId, authorId: actor.id, body: parsed.data.body });
    return ok({ id });
  } catch (error) {
    return err(toAppError(error));
  }
}

export async function updateAnswer(
  deps: AnswerServiceDeps,
  actor: Actor | null | undefined,
  answerId: string,
  body: unknown,
): Promise<Result<{ id: string }>> {
  try {
    assertSignedIn(actor);
    const parsed = answerSchema.safeParse({ body });
    if (!parsed.success) {
      return err(new AppError(parsed.error.issues[0]?.message ?? "Invalid answer.", "VALIDATION", 400));
    }
    const existing = await deps.answers.findById(answerId);
    if (!existing) return err(new AppError("Answer not found.", "NOT_FOUND", 404));
    assertCanModify(actor, existing.authorId);

    await deps.answers.update(answerId, parsed.data.body);
    return ok({ id: answerId });
  } catch (error) {
    return err(toAppError(error));
  }
}

export async function deleteAnswer(
  deps: AnswerServiceDeps,
  actor: Actor | null | undefined,
  answerId: string,
): Promise<Result<{ id: string }>> {
  try {
    assertSignedIn(actor);
    const existing = await deps.answers.findById(answerId);
    if (!existing) return err(new AppError("Answer not found.", "NOT_FOUND", 404));
    assertCanModify(actor, existing.authorId);

    await deps.answers.delete(answerId);
    return ok({ id: answerId });
  } catch (error) {
    return err(toAppError(error));
  }
}

export async function acceptAnswer(
  deps: AnswerServiceDeps,
  actor: Actor | null | undefined,
  questionId: string,
  answerId: string | null,
): Promise<Result<{ id: string }>> {
  try {
    assertSignedIn(actor);
    const question = await deps.questions.findById(questionId);
    if (!question) return err(new AppError("Question not found.", "NOT_FOUND", 404));
    assertCanModify(actor, question.authorId);

    if (answerId) {
      const answerIds = await deps.questions.getAnswerIdsForQuestion(questionId);
      if (!answerIds.includes(answerId)) {
        return err(new AppError("That answer does not belong to this question.", "VALIDATION", 400));
      }
    }

    await deps.questions.setSolvedAnswer(questionId, answerId);
    return ok({ id: questionId });
  } catch (error) {
    return err(toAppError(error));
  }
}
