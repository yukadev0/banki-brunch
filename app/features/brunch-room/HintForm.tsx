import { useEffect, useRef, useState } from "react";
import { Form, useNavigation } from "react-router";
import { Sparkles } from "lucide-react";
import { Button } from "~/components/ui/Button";
import { Textarea } from "~/components/ui/Input";
import type { RoomStatus } from "~/repositories/room/repository";

type HintFormProps = {
  roomQuestionId: string;
  signedIn: boolean;
  roomStatus: RoomStatus;
};

export function HintForm({ roomQuestionId, signedIn, roomStatus }: HintFormProps) {
  const [body, setBody] = useState("");
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const navigation = useNavigation();
  const isAddingHint =
    navigation.state !== "idle" && navigation.formData?.get("intent") === "hint";
  const wasAddingHint = useRef(false);

  useEffect(() => {
    if (wasAddingHint.current && !isAddingHint) setBody("");
    wasAddingHint.current = isAddingHint;
  }, [isAddingHint]);

  if (!signedIn || roomStatus !== "open") return null;

  async function generate() {
    if (!roomQuestionId || generating) return;
    setGenerating(true);
    setGenError(null);
    try {
      const form = new FormData();
      form.set("roomQuestionId", roomQuestionId);
      const res = await fetch("/api/room-hint", { method: "POST", body: form });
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

  return (
    <div className="mt-3">
      <Form method="post" className="flex flex-col gap-2 sm:flex-row">
        <input type="hidden" name="intent" value="hint" />
        <input type="hidden" name="roomQuestionId" value={roomQuestionId} />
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
            onClick={generate}
            title="Generate a hint for this question with Cloudflare AI"
            className="flex-1 whitespace-nowrap sm:flex-none"
          >
            {!generating && <Sparkles size={14} aria-hidden="true" />}
            Generate
          </Button>
          <Button type="submit" size="md" className="flex-1 sm:flex-none">
            Add hint
          </Button>
        </div>
      </Form>
      {genError && (
        <p role="alert" className="mt-2 text-xs text-danger">
          {genError}
        </p>
      )}
    </div>
  );
}
