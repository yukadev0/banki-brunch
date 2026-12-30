import { getSession } from "~/lib/auth.helper";
import { errorStatus } from "~/lib/http";
import { generateRoomHint } from "~/services/hint-ai.service";
import type { Route } from "./+types/room-hint";

export async function action({ request, context }: Route.ActionArgs) {
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed." }, { status: 405 });
  }

  const session = await getSession(context, request);
  const body = (await request.json().catch(() => ({}))) as {
    question?: unknown;
    existingHints?: unknown;
  };

  const result = await generateRoomHint(
    {
      ai: {
        run: (model, input) =>
          context.cloudflare.env.AI.run(model as never, input as never),
      },
    },
    session?.user ?? null,
    { question: body.question, existingHints: body.existingHints },
  );

  if (!result.ok) {
    return Response.json(
      { error: result.error.message },
      { status: errorStatus(result.error) },
    );
  }
  return Response.json(result.value);
}
