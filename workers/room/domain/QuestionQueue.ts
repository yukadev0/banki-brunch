import type { RoomQuestionItem, RoomQuestionStatus } from "~/lib/brunch-room/protocol";

/**
 * Owns the question list and its status transitions for a single live session.
 * Pure TypeScript: no Durable Object, WebSocket or database imports.
 */
export class QuestionQueue {
  private readonly items: RoomQuestionItem[];

  constructor(initial: RoomQuestionItem[] = []) {
    this.items = initial.map((item) => ({ ...item }));
  }

  add(input: Omit<RoomQuestionItem, "status">): RoomQuestionItem {
    const status: RoomQuestionStatus = this.active() ? "queued" : "active";
    const item: RoomQuestionItem = { ...input, status };
    this.items.push(item);
    return { ...item };
  }

  findById(id: string): RoomQuestionItem | null {
    const found = this.items.find((item) => item.id === id);
    return found ? { ...found } : null;
  }

  setStatus(id: string, status: RoomQuestionStatus): boolean {
    const target = this.items.find((item) => item.id === id);
    if (!target) return false;

    if (status === "active") {
      for (const item of this.items) {
        if (item.status === "active") item.status = "queued";
      }
    }
    target.status = status;
    return true;
  }

  active(): RoomQuestionItem | null {
    const found = this.items.find((item) => item.status === "active");
    return found ? { ...found } : null;
  }

  queued(): RoomQuestionItem[] {
    return this.items.filter((item) => item.status === "queued").map((item) => ({ ...item }));
  }

  answered(): RoomQuestionItem[] {
    return this.items
      .filter((item) => item.status === "answered")
      .map((item) => ({ ...item }))
      .reverse();
  }

  toArray(): RoomQuestionItem[] {
    return this.items.map((item) => ({ ...item }));
  }
}
