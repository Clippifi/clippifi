import { SkeletonCard, SkeletonChart, SkeletonHeader, SkeletonLine, SkeletonPage, SkeletonRow, SkeletonStat } from "@/components/app/skeletons";

// Analytics while it loads: filters, the numbers, the big chart, then the top creators and videos.
export default function Loading() {
  return (
    <SkeletonPage>
      <SkeletonHeader />
      <div className="flex flex-wrap gap-2">
        <SkeletonLine className="h-9 w-36 rounded-full" />
        <SkeletonLine className="h-9 w-44 rounded-full" />
        <SkeletonLine className="h-9 w-32 rounded-full" />
      </div>
      <SkeletonCard className="grid grid-cols-2 gap-3 p-3 sm:p-4 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <SkeletonStat key={i} />
        ))}
      </SkeletonCard>
      <SkeletonChart />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {Array.from({ length: 2 }, (_, i) => (
          <SkeletonCard key={i}>
            <SkeletonLine className="h-4 w-28" />
            {Array.from({ length: 5 }, (_, j) => (
              <SkeletonRow key={j} thumb={i === 0 ? "size-8 rounded-full" : "h-10 w-8"} />
            ))}
          </SkeletonCard>
        ))}
      </div>
    </SkeletonPage>
  );
}
