import type { TagSummary } from "~/repositories/tag/repository";
import { PopularTagsCard } from "~/features/tags/PopularTagsCard";
import { BrunchRoomPromoCard } from "./BrunchRoomPromoCard";
import { HowItWorksCard } from "./HowItWorksCard";

export function HomeSidebar({ tags }: { tags: TagSummary[] }) {
  return (
    <aside
      className="space-y-7 border-t-2 border-rule pt-6 lg:border-t-0 lg:border-l lg:border-line lg:pl-8 lg:pt-0"
      aria-label="Sidebar"
    >
      <PopularTagsCard tags={tags} />
      <HowItWorksCard />
      <BrunchRoomPromoCard />
    </aside>
  );
}
