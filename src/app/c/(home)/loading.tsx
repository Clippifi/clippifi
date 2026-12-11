import { SkeletonCampaignRow, SkeletonCard, SkeletonHeader, SkeletonHero, SkeletonLine, SkeletonPage, SkeletonSectionTitle, SkeletonStat } from "@/components/app/skeletons";

// Creator Home while it loads: connect banner, earnings card, joined campaigns, campaigns for you.
export default function Loading() {
  return (
    <SkeletonPage>
      <SkeletonHeader />
      <SkeletonCard className="flex-row items-center gap-3">
        <SkeletonLine className="size-9 shrink-0 rounded-xl" />
        <SkeletonLine className="h-4 w-56 flex-1 sm:flex-none" />
        <SkeletonLine className="ml-auto h-8 w-32 rounded-full max-sm:hidden" />
      </SkeletonCard>
      <SkeletonCard className="gap-4">
        <SkeletonHero />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <SkeletonStat key={i} />
          ))}
        </div>
      </SkeletonCard>
      <section className="flex flex-col gap-3">
        <SkeletonSectionTitle link />
        <SkeletonCampaignRow actions={false} />
        <SkeletonCampaignRow actions={false} />
      </section>
      <section className="flex flex-col gap-3">
        <SkeletonSectionTitle link />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <SkeletonLine key={i} className={`aspect-[4/3] h-auto w-full rounded-card ${i > 0 ? "max-sm:hidden" : ""} ${i > 1 ? "lg:block sm:hidden" : ""}`} />
          ))}
        </div>
      </section>
    </SkeletonPage>
  );
}
