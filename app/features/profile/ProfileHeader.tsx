import { SignOutButton } from "~/features/auth/SignOutButton";
import { formatDate } from "~/lib/http";

type ProfileHeaderProps = {
  user: {
    name: string;
    email?: string | null;
    image?: string | null;
    createdAt: Date;
  };
  isOwn: boolean;
};

export function ProfileHeader({ user, isOwn }: ProfileHeaderProps) {
  return (
    <section className="flex flex-wrap items-end justify-between gap-5 border-b border-rule pb-7">
      <div className="flex items-center gap-4">
        {user.image ? (
          <img
            src={user.image}
            alt=""
            className="h-16 w-16 rounded-xs border border-line object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="flex h-16 w-16 items-center justify-center rounded-xs border border-fg bg-transparent font-display text-2xl font-semibold text-fg">
            {user.name.slice(0, 1).toUpperCase()}
          </span>
        )}
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
            {isOwn ? "Your workspace" : "Community member"}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">
            {user.name}
          </h1>
          {isOwn && user.email ? (
            <p className="mt-0.5 font-mono text-xs text-muted">{user.email}</p>
          ) : (
            <p className="mt-0.5 font-mono text-xs text-muted">
              Joined {formatDate(user.createdAt)}
            </p>
          )}
        </div>
      </div>
      {isOwn && <SignOutButton />}
    </section>
  );
}
