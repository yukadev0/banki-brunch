import { assertSignedIn, type Actor } from "~/lib/permissions";
import { AppError, err, ok, type Result } from "~/lib/result";
import type { ProfileAnswer, AnswerRepository } from "~/repositories/answer/repository";
import type { QuestionRepository } from "~/repositories/question/repository";
import type { QuestionListItem } from "~/repositories/question/types";

export type ProfileData = {
  questions: QuestionListItem[];
  answers: ProfileAnswer[];
  stats: {
    questions: number;
    answers: number;
    acceptedAnswers: number;
    solvedQuestions: number;
  };
};

export type ProfileServiceDeps = {
  questions: Pick<QuestionRepository, "findMany">;
  answers: Pick<AnswerRepository, "findByAuthorId">;
};

export async function getProfile(
  deps: ProfileServiceDeps,
  actor: Actor | null | undefined,
): Promise<Result<ProfileData>> {
  try {
    assertSignedIn(actor);
    const [questions, answers] = await Promise.all([
      deps.questions.findMany({ authorId: actor.id }),
      deps.answers.findByAuthorId(actor.id),
    ]);
    return ok({
      questions,
      answers,
      stats: {
        questions: questions.length,
        answers: answers.length,
        acceptedAnswers: answers.filter((a) => a.isAccepted).length,
        solvedQuestions: questions.filter((q) => q.solvedAnswerId).length,
      },
    });
  } catch (error) {
    if (error instanceof AppError) return err(error);
    return err(new AppError("Something went wrong. Please try again.", "INTERNAL", 500));
  }
}
