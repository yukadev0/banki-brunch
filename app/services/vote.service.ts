import { assertSignedIn, type Actor } from "~/lib/permissions";
import { AppError, err, ok, type Result } from "~/lib/result";
import type { VoteRepository, VoteTargetType } from "~/repositories/vote/repository";
import type { AnswerRepository } from "~/repositories/answer/repository";
import type { QuestionRepository } from "~/repositories/question/repository";

export type VoteServiceDeps = {
  votes: Pick<VoteRepository, "cast">;
  questions: Pick<QuestionRepository, "findById">;
  answers: Pick<AnswerRepository, "findById">;
};

export type VoteResult = { score: number; viewerVote: -1 | 0 | 1 };

export async function castVote(
  deps: VoteServiceDeps,
  actor: Actor | null | undefined,
  targetType: string,
  targetId: string,
  rawValue: unknown,
): Promise<Result<VoteResult>> {
  try {
    assertSignedIn(actor);
    if (targetType !== "question" && targetType !== "answer") {
      return err(new AppError("Invalid vote target.", "VALIDATION", 400));
    }
    const value = Number(rawValue);
    if (value !== 1 && value !== -1) {
      return err(new AppError("Invalid vote value.", "VALIDATION", 400));
    }

    const exists =
      targetType === "question"
        ? await deps.questions.findById(targetId)
        : await deps.answers.findById(targetId);
    if (!exists) return err(new AppError("Item not found.", "NOT_FOUND", 404));

    const result = await deps.votes.cast({
      userId: actor.id,
      targetType: targetType as VoteTargetType,
      targetId,
      value,
    });
    return ok(result);
  } catch (error) {
    if (error instanceof AppError) return err(error);
    return err(new AppError("Something went wrong. Please try again.", "INTERNAL", 500));
  }
}
