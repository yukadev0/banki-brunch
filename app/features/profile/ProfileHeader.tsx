import { SignOutButton } from "~/features/auth/SignOutButton";

type ProfileHeaderProps = {
  user: {
    name: string;
    email: string;
    image?: string | null;
  };
};

export function ProfileHeader({ user }: ProfileHeaderProps) {
  return (
    <section className="card-surface flex flex-wrap items-center justify-between gap-5 p-7">
      <div className="flex items-center gap-4">
        {user.image ? (
          <img
            src={user.image}
            alt=""
            className="h-16 w-16 rounded-2xl object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--color-accent)] font-display text-2xl font-bold text-white">
            {user.name.slice(0, 1).toUpperCase()}
          </span>
        )}
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-accent)]">
            Your workspace
          </p>
          <h1 className="mt-0.5 font-display text-2xl font-bold">{user.name}</h1>
          <p className="mt-0.5 text-sm text-[var(--color-muted)]">{user.email}</p>
        </div>
      </div>
      <SignOutButton />
    </section>
  );
}
