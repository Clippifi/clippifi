import { SkeletonBox, SkeletonCard, SkeletonHeader, SkeletonLine, SkeletonPage, SkeletonRow, SkeletonSectionTitle, SkeletonStat } from "@/components/app/skeletons";

// Brand Home while it loads: greeting, Campaign health (four numbers + budget), then the three lists.
export default function Loading() {
  return (
    <SkeletonPage>
      <SkeletonHeader action />
      <section className="flex flex-col gap-4">
        <SkeletonSectionTitle link />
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
