import { LoadingButton, LoadingProvider } from "@/components/app/loadable";
import { FILTER_GAP, PageHeader } from "@/components/app/page-header";
import { SampleNotice } from "@/components/app/sample-notice";
import { SkeletonCard, SkeletonLine, SkeletonRow } from "@/components/app/skeletons";
import { COMPACT, DOLLARS, StatTile, StatTiles } from "@/components/app/stat-tile";
import { Banknote, Calendar, CheckCircle, ChevronDown, Clapperboard, Eye } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Creator Analytics while it loads: the page's own header and number cards in loading mode
// (DESIGN.md → Loading), then the chart's and the list's shapes.
export default function Loading() {
  return (
    <LoadingProvider>
      <div className={cn("flex flex-col", FILTER_GAP)}>
        <PageHeader
          title="Analytics"
          aside={
            <LoadingButton>
              <Button variant="outline" className="shrink-0">
                <Calendar />
                Last 30 days
                <ChevronDown className="size-3.5" />
              </Button>
            </LoadingButton>
          }
        >
          <SampleNotice />
        </PageHeader>
        <div className="flex flex-col gap-4">
          <StatTiles variant="card">
            <StatTile size="md" backdrop={<Eye />} backdropColor="text-viz-blue" label="Views" value={195_700} format={COMPACT} />
            <StatTile size="md" backdrop={<Banknote />} backdropColor="text-brand-800 dark:text-viz-money" label="Earned" value={336.93} format={DOLLARS} />
            <StatTile size="md" backdrop={<Clapperboard />} backdropColor="text-viz-orange" label="Clips sent" value={7} />
            <StatTile size="md" backdrop={<CheckCircle />} backdropColor="text-viz-pink" label="Approved" value={6} />
          </StatTiles>
          <SkeletonCard className="h-[22rem]">
            <SkeletonLine className="h-4 w-20" />
            <SkeletonLine className="h-8 w-32" />
            <SkeletonLine className="mt-auto h-48 w-full rounded-inner" />
          </SkeletonCard>
          <SkeletonCard>
            <SkeletonLine className="h-5 w-24" />
            {Array.from({ length: 5 }, (_, i) => (
              <SkeletonRow key={i} thumb="h-11 w-8" />
            ))}
          </SkeletonCard>
        </div>
      </div>
    </LoadingProvider>
  );
}
