import { Form } from "react-router";
import { Button } from "~/components/ui/Button";
import { DiscordIcon } from "./DiscordIcon";

type LoginCardProps = {
  redirectTo: string;
  message?: string;
};

export function LoginCard({ redirectTo, message }: LoginCardProps) {
  return (
    <div className="mx-auto max-w-md py-6">
      <div className="card-surface p-7 sm:p-9">
        <h1 className="font-display text-2xl font-bold">Welcome to Banki Brunch</h1>
        <p className="mt-1.5 text-sm text-[var(--color-muted)]">
          Sign in with Discord to ask questions, answer others and vote. No password needed.
        </p>

        <Form method="post" className="mt-6">
          <input type="hidden" name="redirectTo" value={redirectTo} />
          <Button type="submit" className="w-full gap-2.5 bg-[#5865F2] hover:bg-[#4752C4]">
            <DiscordIcon />
            Continue with Discord
          </Button>
        </Form>

        {message && (
          <p role="alert" className="mt-4 text-sm text-[var(--color-danger)]">
            {message}
          </p>
        )}

        <p className="mt-6 text-center text-xs leading-relaxed text-[var(--color-muted)]">
          We only use your Discord account to identify you. Your Discord credentials are never
          shared with Banki Brunch.
        </p>
      </div>
    </div>
  );
}
