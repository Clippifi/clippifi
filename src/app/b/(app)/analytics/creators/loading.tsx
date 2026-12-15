import { LoadingButton, LoadingProvider, LoadingText } from "@/components/app/loadable";
import { FILTER_GAP, PageHeader } from "@/components/app/page-header";
import { SampleNotice } from "@/components/app/sample-notice";
import { SkeletonLine, SkeletonRow } from "@/components/app/skeletons";
import { ArrowLeft, Calendar, ChevronDown, Megaphone } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

// All creators while it loads: the page's own header and filters in loading mode (DESIGN.md → Loading),
// then the search row and the list's shape.
export default function Loading() {
  return (
    <LoadingProvider>
      <div className={cn("flex flex-col", FILTER_GAP)}>
        <div className="flex flex-col gap-2">
          <LoadingText className="flex w-fit items-center gap-1.5 text-small font-medium text-muted">
            <ArrowLeft className="size-4" />
            Analytics
          </LoadingText>
          <PageHeader
            title="All creators"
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
                    Last 30 days
                    <ChevronDown className="size-3.5" />
                  </Button>
                </LoadingButton>
              </div>
            }
          >
            <SampleNotice />
          </PageHeader>
        </div>
        <div className="flex items-center gap-2">
          <SkeletonLine className="h-10 w-full rounded-full sm:max-w-80" />
          <SkeletonLine className="ml-auto h-10 w-32 shrink-0 rounded-full" />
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
