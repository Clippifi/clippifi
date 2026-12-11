import { SkeletonCampaignRow, SkeletonHeader, SkeletonPage, SkeletonTabs } from "@/components/app/skeletons";

// Brand Campaigns while it loads: status tabs, then campaign rows.
export default function Loading() {
  return (
    <SkeletonPage className="gap-4">
      <SkeletonHeader />
      <SkeletonTabs count={5} />
      <div className="flex flex-col gap-3">
        {Array.from({ length: 4 }, (_, i) => (
          <SkeletonCampaignRow key={i} />
        ))}
      </div>
    </SkeletonPage>
  );
}
