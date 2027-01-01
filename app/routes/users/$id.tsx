import { ProfileActivity } from "~/features/profile/ProfileActivity";
import { ProfileHeader } from "~/features/profile/ProfileHeader";
import { ProfileStats } from "~/features/profile/ProfileStats";
import { getSession } from "~/lib/auth.helper";
import { errorResponse } from "~/lib/http";
import { repos } from "~/services/deps";
import { getProfile } from "~/services/profile.service";
import type { Route } from "./+types/$id";

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) return [{ title: "Profile — Banki Brunch" }];
  return [
    {
      title: loaderData.isOwn
        ? "Your Profile — Banki Brunch"
        : `${loaderData.user.name} — Banki Brunch`,
    },
  ];
}

export async function loader({ params, request, context }: Route.LoaderArgs) {
  const r = repos(context);
  const [session, profileUser] = await Promise.all([
    getSession(context, request),
    r.users.findById(params.id),
  ]);
  if (!profileUser) throw new Response("User not found", { status: 404 });

  const isOwn = session?.user.id === profileUser.id;
  const result = await getProfile(
    { questions: r.questions, answers: r.answers },
    profileUser.id,
  );
  if (!result.ok) throw errorResponse(result.error);

  return {
    user: {
      id: profileUser.id,
      name: profileUser.name,
      image: profileUser.image,
      createdAt: profileUser.createdAt,
      email: isOwn ? profileUser.email : null,
    },
    isOwn,
    ...result.value,
  };
}

export default function UserProfile({ loaderData }: Route.ComponentProps) {
  const { user, isOwn, questions, answers, stats } = loaderData;

  return (
    <div className="space-y-8">
      <ProfileHeader user={user} isOwn={isOwn} />
      <ProfileStats stats={stats} />
      <ProfileActivity questions={questions} answers={answers} isOwn={isOwn} />
    </div>
  );
}
