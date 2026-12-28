import type { TagSummary } from "~/repositories/tag/repository";
import { PopularTagsCard } from "~/features/tags/PopularTagsCard";
import { BrunchRoomPromoCard } from "./BrunchRoomPromoCard";
import { HowItWorksCard } from "./HowItWorksCard";

export function HomeSidebar({ tags }: { tags: TagSummary[] }) {
  return (
    <aside className="space-y-5" aria-label="Sidebar">
      <PopularTagsCard tags={tags} />
      <HowItWorksCard />
      <BrunchRoomPromoCard />
    </aside>
  );
}
