import { SkeletonBox, SkeletonCard, SkeletonLine, SkeletonPage, SkeletonRow, SkeletonStat } from "@/components/app/skeletons";

// Brand Home while it loads: greeting, Campaign health (four numbers + budget), then the three lists.
export default function Loading() {
  return (
    <SkeletonPage>
      {/* The greeting and the range button. */}
      <div className="flex items-end justify-between gap-3 pt-2">
        <div className="flex flex-col gap-2">
          <SkeletonLine className="h-8 w-64" />
          <SkeletonLine className="h-5 w-40 rounded-full" />
        </div>
        <SkeletonLine className="h-10 w-36 rounded-full" />
      </div>
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <SkeletonLine className="h-5 w-36" />
          <SkeletonLine className="h-4 w-24" />
        </div>
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
          <SkeletonCard className="grid grid-cols-2 gap-3 p-3 sm:p-4">
            {Array.from({ length: 4 }, (_, i) => (
              <SkeletonStat key={i} />
            ))}
          </SkeletonCard>
          <SkeletonCard className="gap-4">
            <SkeletonLine className="h-4 w-32" />
            <div className="flex items-center gap-5">
              <SkeletonBox className="size-24 shrink-0 rounded-full p-0 sm:size-28" />
              <div className="flex flex-1 flex-col gap-3">
                {Array.from({ length: 4 }, (_, i) => (
                  <SkeletonLine key={i} className="h-3 w-full" />
                ))}
              </div>
            </div>
          </SkeletonCard>
        </div>
      </section>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <SkeletonCard key={i}>
            <SkeletonLine className="h-4 w-24" />
            {Array.from({ length: 3 }, (_, j) => (
              <SkeletonRow key={j} thumb="size-8" value={i === 1} />
            ))}
          </SkeletonCard>
        ))}
      </div>
    </SkeletonPage>
  );
}
