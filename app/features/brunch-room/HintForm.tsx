import { useState, type FormEvent } from "react";
import { Button } from "~/components/ui/Button";
import { Textarea } from "~/components/ui/Input";
import type { RoomCommandSender } from "~/lib/brunch-room/protocol";
import { routes } from "~/lib/routes";
import { useRoomCommand } from "./useRoomCommand";

type HintFormProps = {
  questionId: string;
  questionBody: string;
  existingHints: string[];
  send: RoomCommandSender;
};

/** Rendered only for the current presenter. */
export function HintForm({
  questionId,
  questionBody,
  existingHints,
  send,
}: HintFormProps) {
  const [body, setBody] = useState("");
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const { run, pending, error } = useRoomCommand(send);

  async function generate() {
    if (!questionId || generating) return;
    setGenerating(true);
    setGenError(null);
    try {
      const res = await fetch(routes.api.roomHint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: questionBody,
          existingHints,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        hint?: string;
        error?: string;
      };
      if (!res.ok || !data.hint) {
        setGenError(data.error ?? "Could not generate a hint right now. Please try again.");
      } else {
        setBody(data.hint);
      }
    } catch {
      setGenError("Could not reach the AI service. Please try again.");
    } finally {
      setGenerating(false);
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = await run({ type: "hint.add", questionId, body });
    if (result.ok) {
      setBody("");
      setGenError(null);
    }
  }

  const displayedError = error ?? genError;

  return (
    <div className="mt-4 border-t border-line pt-4">
      <form onSubmit={onSubmit} className="flex flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor="hint-body">
          Add a hint
        </label>
        <Textarea
          id="hint-body"
          name="body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          required
          minLength={4}
          maxLength={1000}
          placeholder="Give a hint..."
          className="min-h-16 flex-1 resize-none"
        />
        <div className="flex gap-2 sm:flex-col sm:justify-end">
          <Button
            type="button"
            variant="secondary"
            size="md"
            loading={generating}
            disabled={pending}
            onClick={generate}
            title="Generate a hint for this question with Cloudflare AI"
            className="flex-1 whitespace-nowrap sm:flex-none"
          >
            Generate
          </Button>
          <Button type="submit" size="md" loading={pending} className="flex-1 sm:flex-none">
            Add hint
          </Button>
        </div>
      </form>
      {displayedError ? (
        <p role="alert" className="mt-2 text-xs text-danger">
          {displayedError}
        </p>
      ) : null}
    </div>
  );
}
