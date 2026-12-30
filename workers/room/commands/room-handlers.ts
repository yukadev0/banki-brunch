import type { ClientCommand } from "~/lib/brunch-room/protocol";
import {
  missingSessionResult,
  toHandlerResult,
  type CommandHandler,
  type HandlerContext,
  type HandlerResult,
} from "./types";

export class OpenRoomHandler implements CommandHandler {
  readonly type = "room.open" as const;

  handle(ctx: HandlerContext): HandlerResult {
    if (ctx.getSession()) {
      return { changed: false, outcome: { ok: true, notice: "The Brunch Room is already open." } };
    }
    ctx.openSession();
    return { changed: true, outcome: { ok: true, notice: "The Brunch Room is now open." } };
  }
}

export class CloseRoomHandler implements CommandHandler {
  readonly type = "room.close" as const;

  handle(ctx: HandlerContext): HandlerResult {
    const session = ctx.getSession();
    if (!session) return { changed: false, outcome: { ok: true } };

    const allowed = session.canClose(ctx.sender.userId);
    if (!allowed.ok) return toHandlerResult(allowed);

    ctx.closeSession();
    return { changed: true, outcome: { ok: true, notice: "The Brunch Room is closed." } };
  }
}

export class ClaimPresenterHandler implements CommandHandler {
  readonly type = "presenter.claim" as const;

  handle(ctx: HandlerContext): HandlerResult {
    const session = ctx.getSession();
    if (!session) return missingSessionResult();
    return toHandlerResult(
      session.claimPresenter({
        userId: ctx.sender.userId,
        name: ctx.sender.name,
        image: ctx.sender.image,
      }),
    );
  }
}

export class ReleasePresenterHandler implements CommandHandler {
  readonly type = "presenter.release" as const;

  handle(ctx: HandlerContext): HandlerResult {
    const session = ctx.getSession();
    if (!session) return missingSessionResult();
    return toHandlerResult(session.releasePresenter(ctx.sender.userId));
  }
}

export class AskQuestionHandler implements CommandHandler<"question.ask"> {
  readonly type = "question.ask" as const;

  handle(ctx: HandlerContext, command: Extract<ClientCommand, { type: "question.ask" }>): HandlerResult {
    const session = ctx.getSession();
    if (!session) return missingSessionResult();
    return toHandlerResult(
      session.askQuestion(
        { id: ctx.sender.userId, name: ctx.sender.name },
        command.body,
        ctx.now,
      ),
    );
  }
}

export class SetQuestionStatusHandler implements CommandHandler<"question.status"> {
  readonly type = "question.status" as const;

  handle(
    ctx: HandlerContext,
    command: Extract<ClientCommand, { type: "question.status" }>,
  ): HandlerResult {
    const session = ctx.getSession();
    if (!session) return missingSessionResult();
    return toHandlerResult(
      session.setQuestionStatus(ctx.sender.userId, command.questionId, command.status),
    );
  }
}

export class AddHintHandler implements CommandHandler<"hint.add"> {
  readonly type = "hint.add" as const;

  handle(ctx: HandlerContext, command: Extract<ClientCommand, { type: "hint.add" }>): HandlerResult {
    const session = ctx.getSession();
    if (!session) return missingSessionResult();
    return toHandlerResult(
      session.addHint(
        { id: ctx.sender.userId, name: ctx.sender.name },
        command.questionId,
        command.body,
        ctx.now,
      ),
    );
  }
}

export function createCommandHandlers(): CommandHandler[] {
  return [
    new OpenRoomHandler(),
    new CloseRoomHandler(),
    new ClaimPresenterHandler(),
    new ReleasePresenterHandler(),
    new AskQuestionHandler(),
    new SetQuestionStatusHandler(),
    new AddHintHandler(),
  ];
}
