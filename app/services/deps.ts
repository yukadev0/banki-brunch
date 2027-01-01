import type { AppLoadContext } from "react-router";
import { AnswerRepository } from "~/repositories/answer/repository";
import { QuestionRepository } from "~/repositories/question/repository";
import { TagRepository } from "~/repositories/tag/repository";
import { UserRepository } from "~/repositories/user/repository";
import { VoteRepository } from "~/repositories/vote/repository";
import type { QuestionTagDeps } from "./question.service";
import type { TagServiceDeps } from "./tag.service";

export function questionDeps(context: AppLoadContext): QuestionTagDeps {
  return {
    questions: new QuestionRepository(context.db),
    tags: new TagRepository(context.db),
  };
}

export function tagDeps(context: AppLoadContext): TagServiceDeps {
  return { tags: new TagRepository(context.db) };
}

export function repos(context: AppLoadContext) {
  return {
    questions: new QuestionRepository(context.db),
    answers: new AnswerRepository(context.db),
    tags: new TagRepository(context.db),
    users: new UserRepository(context.db),
    votes: new VoteRepository(context.db),
  };
}
