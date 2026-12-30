export type QuestionListItem = {
  id: string;
  title: string;
  body: string;
  authorId: string;
  authorName: string;
  solvedAnswerId: string | null;
  createdAt: Date;
  updatedAt: Date;
  answerCount: number;
  voteScore: number;
  tags: string[];
};

export type QuestionDetail = QuestionListItem & {
  authorEmail: string;
};

export type CreateQuestionInput = {
  authorId: string;
  title: string;
  body: string;
  tagSlugs: string[];
};

export type UpdateQuestionInput = {
  title?: string;
  body?: string;
  tagSlugs?: string[];
};

export type QuestionFilter = "newest" | "unanswered" | "most_voted" | "solved";

export type ListQuestionsOptions = {
  filter?: QuestionFilter;
  search?: string;
  tagSlug?: string;
  authorId?: string;
};
