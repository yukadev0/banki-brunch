import type { ProfileData } from "~/services/profile.service";
import { ProfileAnswerList } from "./ProfileAnswerList";
import { ProfileQuestionList } from "./ProfileQuestionList";

export function ProfileActivity({
  questions,
  answers,
  isOwn = true,
}: Pick<ProfileData, "questions" | "answers"> & { isOwn?: boolean }) {
  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <ProfileQuestionList questions={questions} isOwn={isOwn} />
      <ProfileAnswerList answers={answers} isOwn={isOwn} />
    </div>
  );
}
