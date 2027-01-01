import { Link } from "react-router";
import { Badge } from "~/components/ui/Badge";
import { formatDate } from "~/lib/http";
import { routes } from "~/lib/routes";
import type { ProfileData } from "~/services/profile.service";

type ProfileAnswerListProps = {
  answers: ProfileData["answers"];
  isOwn?: boolean;
};

export function ProfileAnswerList({ answers, isOwn = true }: ProfileAnswerListProps) {
  return (
    <section aria-labelledby="my-answers" className="border-t-2 border-rule pt-4">
      <h2 id="my-answers" className="font-display text-xl font-semibold">
        {isOwn ? "Your answers" : "Answers"}
      </h2>
      {answers.length === 0 ? (
        <p className="mt-3 text-sm text-muted">
          {isOwn ? "You have not answered any questions yet." : "No answers yet."}
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-line border-b border-line">
          {answers.map((a) => (
            <li key={a.id} className="py-4">
              <Link
                to={routes.questions.detail(a.questionId)}
                className="font-display text-base font-semibold leading-snug hover:text-accent"
              >
                {a.questionTitle}
              </Link>
              <p className="mt-1.5 line-clamp-2 text-sm text-muted">{a.body}</p>
              <div className="mt-2 flex items-center gap-3 font-mono text-[11px] text-muted">
                <span>{formatDate(a.createdAt)}</span>
                {a.isAccepted && <Badge tone="success">Accepted</Badge>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
