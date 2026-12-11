import { SkeletonBox, SkeletonCard, SkeletonHeader, SkeletonHero, SkeletonLine, SkeletonPage, SkeletonStat, SkeletonTabs } from "@/components/app/skeletons";

// Earnings while it loads: the balance card, tabs, then the rounds.
export default function Loading() {
  return (
    <SkeletonPage>
      <SkeletonHeader />
      <SkeletonCard className="gap-4">
        <SkeletonHero />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <SkeletonStat key={i} />
          ))}
        </div>
      </SkeletonCard>
      <div className="flex flex-col gap-4">
        <SkeletonTabs count={2} variant="underline" />
        <SkeletonLine className="h-3.5 w-72 max-w-full" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => (
            <SkeletonCard key={i}>
              <div className="flex items-center gap-3">
                <SkeletonLine className="size-10 shrink-0 rounded-xl" />
                <div className="flex flex-1 flex-col gap-2">
                  <SkeletonLine className="h-3.5 w-4/5" />
                  <SkeletonLine className="h-3 w-20" />
                </div>
              </div>
              <SkeletonBox className="flex-row justify-between p-3">
                <SkeletonLine className="h-3 w-28" />
                <SkeletonLine className="h-3.5 w-14" />
              </SkeletonBox>
            </SkeletonCard>
          ))}
        </div>
      </div>
    </SkeletonPage>
  );
}
