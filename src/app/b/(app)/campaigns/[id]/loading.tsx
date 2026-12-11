import { SkeletonCard, SkeletonLine, SkeletonPage, SkeletonTabs } from "@/components/app/skeletons";

// A brand's campaign while it loads: title and actions, tabs, the rates and brief, the budget panel.
export default function Loading() {
  return (
    <SkeletonPage className="gap-4">
      <SkeletonLine className="h-3.5 w-24" />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-2.5">
          <SkeletonLine className="h-7 w-72 max-w-full" />
          <SkeletonLine className="h-5 w-40" />
        </div>
        <SkeletonLine className="h-9 w-64 rounded-full max-sm:hidden" />
      </div>
      <SkeletonTabs count={3} variant="underline" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="flex flex-col gap-4">
          <SkeletonCard>
            <SkeletonLine className="h-3.5 w-16" />
            <SkeletonLine className="h-5 w-36" />
            <div className="flex gap-2">
              <SkeletonLine className="h-8 w-16 rounded-full" />
              <SkeletonLine className="h-8 w-20 rounded-full" />
              <SkeletonLine className="h-8 w-28 rounded-full" />
            </div>
          </SkeletonCard>
          <SkeletonCard className="gap-5">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="grid grid-cols-[5rem_minmax(0,1fr)] gap-4">
                <SkeletonLine className="h-3.5 w-14" />
                <SkeletonLine className="h-3.5 w-4/5" />
              </div>
            ))}
          </SkeletonCard>
        </div>
        <SkeletonCard className="p-2">
          <SkeletonLine className="aspect-video h-auto w-full rounded-2xl" />
          <div className="flex flex-col gap-3 p-2">
            <SkeletonLine className="h-3 w-20" />
            <SkeletonLine className="h-5 w-28" />
            <SkeletonLine className="h-1.5 w-full rounded-full" />
            {Array.from({ length: 3 }, (_, i) => (
              <SkeletonLine key={i} className="h-3 w-full" />
            ))}
          </div>
        </SkeletonCard>
      </div>
    </SkeletonPage>
  );
}
