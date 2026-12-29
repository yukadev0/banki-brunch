import type { ProfileData } from "~/services/profile.service";
import { ProfileAnswerList } from "./ProfileAnswerList";
import { ProfileQuestionList } from "./ProfileQuestionList";

export function ProfileActivity({
  questions,
  answers,
}: Pick<ProfileData, "questions" | "answers">) {
  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <ProfileQuestionList questions={questions} />
      <ProfileAnswerList answers={answers} />
    </div>
  );
}
