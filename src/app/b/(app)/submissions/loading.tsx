import { LoadingProvider } from "@/components/app/loadable";
import { PageHeader } from "@/components/app/page-header";
import { SampleNotice } from "@/components/app/sample-notice";
import { SkeletonBox, SkeletonCard, SkeletonLine, SkeletonPage, SkeletonStat, SkeletonTabs } from "@/components/app/skeletons";

// Submissions while it loads: status tabs and search, then a clip to review.
export default function Loading() {
  return (
    <LoadingProvider>
      <SkeletonPage>
        <div className="flex flex-col gap-1.5">
          <PageHeader title="Submissions" info="Decide each clip within 72 hours." />
          <SampleNotice />
        </div>
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <SkeletonTabs count={3} />
            <SkeletonLine className="h-9 w-56 rounded-full max-sm:w-9" />
          </div>
          {Array.from({ length: 2 }, (_, i) => (
            <SkeletonCard key={i} className="gap-4">
              <div className="flex items-center gap-3">
                <SkeletonLine className="size-9 shrink-0 rounded-full" />
                <div className="flex flex-1 flex-col gap-2">
                  <SkeletonLine className="h-3.5 w-28" />
                  <SkeletonLine className="h-3 w-40" />
                </div>
                <SkeletonLine className="h-8 w-40 rounded-full max-sm:hidden" />
              </div>
              <div className="grid grid-cols-[8rem_minmax(0,1fr)] gap-3 sm:grid-cols-[10rem_minmax(0,1fr)]">
                <SkeletonLine className="aspect-[9/16] h-auto w-full rounded-2xl" />
                <div className="flex flex-col gap-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <SkeletonStat />
                    <SkeletonStat className="max-sm:hidden" />
                    <SkeletonStat className="max-sm:hidden" />
                  </div>
                  <SkeletonBox className="flex-1 max-sm:hidden" />
                </div>
              </div>
            </SkeletonCard>
          ))}
        </div>
      </SkeletonPage>
    </LoadingProvider>
  );
}
