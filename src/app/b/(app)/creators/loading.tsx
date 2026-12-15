import { LoadingButton, LoadingProvider } from "@/components/app/loadable";
import { FILTER_GAP, PageHeader } from "@/components/app/page-header";
import { SampleNotice } from "@/components/app/sample-notice";
import { SkeletonLine, SkeletonRow } from "@/components/app/skeletons";
import { Calendar, ChevronDown, Megaphone } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

// Creators while it loads: the page's own header and filters in loading mode (DESIGN.md → Loading),
// then the tabs, search and the list's shape.
export default function Loading() {
  return (
    <LoadingProvider>
      <div className={cn("flex flex-col", FILTER_GAP)}>
        <PageHeader
          title="Creators"
          aside={
            <div className="flex items-center gap-2 overflow-hidden pb-1 sm:flex-wrap @4xl/page-header:justify-end @4xl/page-header:pb-0">
              <LoadingButton>
                <Button variant="outline" className="shrink-0">
                  <Megaphone />
                  All campaigns
                  <ChevronDown className="size-3.5" />
                </Button>
              </LoadingButton>
              <LoadingButton>
                <Tabs value="paid">
                  <TabsList variant="segmented" aria-label="Which clips count">
                    <TabsTrigger value="paid">Paid</TabsTrigger>
                    <TabsTrigger value="pending">Paid + pending</TabsTrigger>
                  </TabsList>
                </Tabs>
              </LoadingButton>
              <LoadingButton>
                <Button variant="outline" className="shrink-0">
                  <Calendar />
                  All time
                  <ChevronDown className="size-3.5" />
                </Button>
              </LoadingButton>
            </div>
          }
        >
          <SampleNotice />
        </PageHeader>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <LoadingButton>
            <Tabs value="all">
              <TabsList variant="segmented" aria-label="Which creators">
                <TabsTrigger value="all">All 13</TabsTrigger>
                <TabsTrigger value="active">Active 9</TabsTrigger>
                <TabsTrigger value="blocked">Blocked 0</TabsTrigger>
              </TabsList>
            </Tabs>
          </LoadingButton>
          <div className="flex flex-1 items-center gap-2 sm:justify-end">
            <SkeletonLine className="h-10 w-full rounded-full sm:max-w-80" />
            <SkeletonLine className="h-10 w-32 shrink-0 rounded-full" />
          </div>
        </div>
        <div className="flex flex-col gap-2 rounded-card bg-surface p-3">
          {Array.from({ length: 8 }, (_, i) => (
            <SkeletonRow key={i} thumb="size-8" />
          ))}
        </div>
      </div>
    </LoadingProvider>
  );
}
