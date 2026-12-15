import { LoadingButton, LoadingProvider } from "@/components/app/loadable";
import { PageHeader } from "@/components/app/page-header";
import { SkeletonCard, SkeletonLine, SkeletonPage, SkeletonTabs } from "@/components/app/skeletons";
import { Download } from "@/components/icons";
import { Button } from "@/components/ui/button";

// Waitlist while it loads: tabs, search and role filter, then the people.
export default function Loading() {
  return (
    <LoadingProvider>
    <SkeletonPage className="gap-4">
      <div className="flex flex-col gap-1.5">
        <div className="flex items-end justify-between gap-3">
          <PageHeader title="Waitlist" info="People who joined on clippifi.com." />
          <LoadingButton>
            <Button variant="ghost" size="sm" className="h-9 shrink-0">
              <Download />
              Export
            </Button>
          </LoadingButton>
        </div>
      </div>
      <SkeletonTabs count={4} variant="underline" />
      <div className="flex items-center justify-between gap-3">
        <SkeletonLine className="h-9 w-72 rounded-full max-sm:flex-1" />
        <SkeletonTabs count={3} />
      </div>
      <SkeletonCard className="gap-0 p-0">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="flex items-center gap-4 border-b border-separator px-4 py-3.5 last:border-0">
            <div className="flex flex-1 flex-col gap-2">
              <SkeletonLine className="h-3.5 w-32" />
              <SkeletonLine className="h-3 w-40" />
            </div>
            <SkeletonLine className="h-3.5 w-16 max-sm:hidden" />
            <SkeletonLine className="h-3.5 w-24 max-sm:hidden" />
            <SkeletonLine className="h-7 w-20 rounded-full" />
          </div>
        ))}
      </SkeletonCard>
    </SkeletonPage>
    </LoadingProvider>
  );
}
