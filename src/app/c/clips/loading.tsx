import { SkeletonCard, SkeletonHeader, SkeletonLine, SkeletonPage, SkeletonTabs } from "@/components/app/skeletons";

// My clips while it loads: status tabs, then clip cards.
export default function Loading() {
  return (
    <SkeletonPage className="gap-5">
      <SkeletonHeader />
      <SkeletonTabs count={5} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(min(100%,380px),1fr))]">
        {Array.from({ length: 6 }, (_, i) => (
          <SkeletonCard key={i} className="flex-row gap-3 p-2.5">
            <SkeletonLine className="h-24 w-20 shrink-0 rounded-2xl" />
            <div className="flex flex-1 flex-col gap-2 py-1">
              <SkeletonLine className="h-3 w-24" />
              <SkeletonLine className="h-3.5 w-4/5" />
              <SkeletonLine className="h-5 w-20 rounded-full" />
              <div className="mt-auto flex justify-between">
                <SkeletonLine className="h-3 w-12" />
                <SkeletonLine className="h-3.5 w-12" />
              </div>
            </div>
          </SkeletonCard>
        ))}
      </div>
    </SkeletonPage>
  );
}
