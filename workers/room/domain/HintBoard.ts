import type { RoomHintItem } from "~/lib/brunch-room/protocol";

/**
 * Stores hints created during the live session, indexed per question on demand.
 */
export class HintBoard {
  private readonly items: RoomHintItem[];

  constructor(initial: RoomHintItem[] = []) {
    this.items = initial.map((item) => ({ ...item }));
  }

  add(item: RoomHintItem): void {
    this.items.push({ ...item });
  }

  byQuestion(): Record<string, RoomHintItem[]> {
    const grouped: Record<string, RoomHintItem[]> = {};
    for (const hint of this.items) {
      const list = grouped[hint.roomQuestionId] ?? [];
      list.push({ ...hint });
      grouped[hint.roomQuestionId] = list;
    }
    return grouped;
  }

  toArray(): RoomHintItem[] {
    return this.items.map((item) => ({ ...item }));
  }
}
