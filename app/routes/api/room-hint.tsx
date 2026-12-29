import { getSession } from "~/lib/auth.helper";
import { errorStatus } from "~/lib/http";
import { repos } from "~/services/deps";
import { generateRoomHint } from "~/services/hint-ai.service";
import type { Route } from "./+types/room-hint";

export async function action({ request, context }: Route.ActionArgs) {
  const session = await getSession(context, request);
  const form = await request.formData();
  const r = repos(context);

  const result = await generateRoomHint(
    {
      rooms: r.rooms,
      ai: {
        run: (model, input) =>
          context.cloudflare.env.AI.run(model as never, input as never),
      },
    },
    session?.user ?? null,
    String(form.get("roomQuestionId") ?? ""),
  );

  if (!result.ok) {
    return Response.json(
      { error: result.error.message },
      { status: errorStatus(result.error) },
    );
  }
  return Response.json(result.value);
}
