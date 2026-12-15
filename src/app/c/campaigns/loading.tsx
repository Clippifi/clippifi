import { CampaignCard } from "@/components/app/campaign-card";
import { FeaturedCarousel } from "@/components/app/featured-carousel";
import { PinnedToolbar } from "@/components/app/header-action";
import { LoadingButton, LoadingProvider } from "@/components/app/loadable";
import { PageHeader } from "@/components/app/page-header";
import { SampleNotice } from "@/components/app/sample-notice";
import { ScrollRail } from "@/components/app/scroll-rail";
import { SkeletonLine } from "@/components/app/skeletons";
import { Filter } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PLACEHOLDER_FOR_YOU } from "@/lib/placeholders";

// Discover while it loads: the page's own header, toolbar, featured slide and first rail in loading
// mode (DESIGN.md → Loading). Full width like the page (data-page-width).
export default function Loading() {
  return (
    <LoadingProvider>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <PageHeader title="Discover" />
          <SampleNotice />
        </div>
        <div data-page-width="full" className="flex flex-col gap-8">
          <PinnedToolbar className="-mb-6!">
            <div className="flex items-center gap-2 md:gap-3">
              <div className="relative min-w-0 flex-1 md:max-w-80">
                <SkeletonLine className="h-11 w-full rounded-full" />
              </div>
              <div className="ml-auto hidden xl:block">
                <LoadingButton>
                  <Tabs value="all">
                    <TabsList variant="segmented" aria-label="Campaign type">
                      {["All 7", "Clipping 2", "UGC 2", "Sound 2", "Logo 1"].map((t, i) => (
                        <TabsTrigger key={t} value={i === 0 ? "all" : t}>
                          {t}
                        </TabsTrigger>
                      ))}
                    </TabsList>
                  </Tabs>
                </LoadingButton>
              </div>
              <LoadingButton>
                <Button variant="outline" className="h-11 shrink-0 px-4">
                  <Filter />
                  Filters
                </Button>
              </LoadingButton>
            </div>
          </PinnedToolbar>
          <FeaturedCarousel campaigns={PLACEHOLDER_FOR_YOU} />
          <ScrollRail title="Beginner friendly" subtitle="Paid before 2,000 views, reviewed fast">
            {PLACEHOLDER_FOR_YOU.map((c) => (
              <CampaignCard key={c.id} campaign={c} />
            ))}
          </ScrollRail>
        </div>
      </div>
    </LoadingProvider>
  );
}
