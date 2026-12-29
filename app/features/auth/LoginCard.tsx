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
      <div className="sheet p-7 sm:p-9">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
          Members only
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">
          Welcome to Banki Brunch
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Sign in with Discord to ask questions, answer others and vote. No password needed.
        </p>

        <Form method="post" className="mt-6">
          <input type="hidden" name="redirectTo" value={redirectTo} />
          <Button
            type="submit"
            className="w-full gap-2.5 border-[#5865F2] bg-[#5865F2] text-white hover:border-[#4752C4] hover:bg-[#4752C4]"
          >
            <DiscordIcon />
            Continue with Discord
          </Button>
        </Form>

        {message && (
          <p role="alert" className="mt-4 text-sm text-danger">
            {message}
          </p>
        )}

        <p className="mt-6 border-t border-line pt-4 text-xs leading-relaxed text-muted">
          We only use your Discord account to identify you. Your Discord credentials are never
          shared with Banki Brunch.
        </p>
      </div>
    </div>
  );
}
