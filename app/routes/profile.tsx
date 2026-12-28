import { redirect, useLoaderData } from "react-router";
import type { Route } from "./+types/profile";
import { getSession } from "~/lib/auth.helper";
import { errorResponse } from "~/lib/http";
import { repos } from "~/services/deps";
import { getProfile } from "~/services/profile.service";
import { ProfileActivity } from "~/features/profile/ProfileActivity";
import { ProfileHeader } from "~/features/profile/ProfileHeader";
import { ProfileStats } from "~/features/profile/ProfileStats";

export const meta = () => [{ title: "Your Profile — Banki Brunch" }];

export async function loader({ request, context }: Route.LoaderArgs) {
  const session = await getSession(context, request);
  if (!session) return redirect("/login?redirectTo=/profile");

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

export default function Profile() {
  const { user, questions, answers, stats } = useLoaderData<typeof loader>();

  return (
    <div className="space-y-7">
      <ProfileHeader user={user} />
      <ProfileStats stats={stats} />
      <ProfileActivity questions={questions} answers={answers} />
    </div>
  );
}
