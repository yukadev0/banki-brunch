import { redirect } from "react-router";
import { ProfileActivity } from "~/features/profile/ProfileActivity";
import { ProfileHeader } from "~/features/profile/ProfileHeader";
import { ProfileStats } from "~/features/profile/ProfileStats";
import { getSession } from "~/lib/auth.helper";
import { errorResponse } from "~/lib/http";
import { routes, withSearch } from "~/lib/routes";
import { repos } from "~/services/deps";
import { getProfile } from "~/services/profile.service";
import type { Route } from "./+types/profile";

export const meta = () => [{ title: "Your Profile — Banki Brunch" }];

export async function loader({ request, context }: Route.LoaderArgs) {
  const session = await getSession(context, request);
  if (!session) return redirect(withSearch(routes.login, { redirectTo: routes.profile }));

  const r = repos(context);
  const result = await getProfile(
    { questions: r.questions, answers: r.answers },
    session.user,
  );
  if (!result.ok) throw errorResponse(result.error);

  return {
    user: {
      name: session.user.name,
      email: session.user.email,
      image: session.user.image,
    },
    ...result.value,
  };
}

export default function Profile({ loaderData }: Route.ComponentProps) {
  const { user, questions, answers, stats } = loaderData;

  return (
    <div className="space-y-8">
      <ProfileHeader user={user} />
      <ProfileStats stats={stats} />
      <ProfileActivity questions={questions} answers={answers} />
    </div>
  );
}
