import { SkeletonCard, SkeletonHeader, SkeletonLine, SkeletonPage, SkeletonSectionTitle, SkeletonTabs } from "@/components/app/skeletons";

// Discover while it loads: search and type tabs, the featured campaign, then a row of campaigns.
export default function Loading() {
  return (
    <SkeletonPage className="gap-8">
      <div className="flex flex-col gap-4">
        <SkeletonHeader />
        <div className="flex items-center justify-between gap-3">
          <SkeletonLine className="h-9 w-56 rounded-full max-sm:flex-1" />
          <div className="max-sm:hidden">
            <SkeletonTabs count={5} />
          </div>
        </div>
      </div>
      <SkeletonLine className="h-72 w-full rounded-card sm:h-80" />
      <section className="flex flex-col gap-3">
        <SkeletonSectionTitle />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <SkeletonCard key={i} className={i > 0 ? "max-sm:hidden" : ""}>
              <SkeletonLine className="aspect-video h-auto w-full rounded-2xl" />
              <SkeletonLine className="h-3 w-24" />
              <SkeletonLine className="h-4 w-4/5" />
              <SkeletonLine className="h-1.5 w-full rounded-full" />
            </SkeletonCard>
          ))}
        </div>
      </section>
    </SkeletonPage>
  );
}
