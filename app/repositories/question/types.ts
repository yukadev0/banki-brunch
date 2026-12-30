import type { question, user } from "~/db/schemas";

export type QuestionListItem = typeof question.$inferSelect & {
  authorName: (typeof user.$inferSelect)["name"];
  answerCount: number;
  voteScore: number;
  tags: string[];
};

export type QuestionDetail = QuestionListItem & {
  authorEmail: (typeof user.$inferSelect)["email"];
};

export type CreateQuestionInput = Pick<
  typeof question.$inferInsert,
  "authorId" | "title" | "body"
> & {
  tagSlugs: string[];
};

export type UpdateQuestionInput = Partial<
  Pick<typeof question.$inferInsert, "title" | "body"> & {
    tagSlugs: string[];
  }
>;

export type QuestionFilter = "newest" | "unanswered" | "most_voted" | "solved";

export type ListQuestionsOptions = {
  filter?: QuestionFilter;
  search?: string;
  tagSlug?: string;
  authorId?: string;
};
