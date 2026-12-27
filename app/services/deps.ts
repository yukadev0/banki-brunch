import type { AppLoadContext } from "react-router";
import { AnswerRepository } from "~/repositories/answer/repository";
import { QuestionRepository } from "~/repositories/question/repository";
import { RoomRepository } from "~/repositories/room/repository";
import { TagRepository } from "~/repositories/tag/repository";
import { VoteRepository } from "~/repositories/vote/repository";
import type { QuestionServiceDeps } from "./question.service";

export function questionDeps(context: AppLoadContext): QuestionServiceDeps {
  return { questions: new QuestionRepository(context.db) };
}

export function repos(context: AppLoadContext) {
  return {
    questions: new QuestionRepository(context.db),
    answers: new AnswerRepository(context.db),
    tags: new TagRepository(context.db),
    votes: new VoteRepository(context.db),
    rooms: new RoomRepository(context.db),
  };
}
