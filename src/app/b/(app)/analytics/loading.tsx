import { AnalyticsActions } from "@/components/app/analytics-actions";
import { InfoTip } from "@/components/app/info-tip";
import { LoadingButton, LoadingProvider, LoadingText } from "@/components/app/loadable";
import { SampleNotice } from "@/components/app/sample-notice";
import { SkeletonCard, SkeletonLine, SkeletonRow } from "@/components/app/skeletons";
import { COMPACT, DOLLARS, StatPair, StatTile, StatTiles } from "@/components/app/stat-tile";
import { Banknote, Calendar, ChevronDown, Eye, Heart, Megaphone, Percent } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

/** A titled group of small tiles, as the page draws "Cost" and "Clips". */
function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <LoadingText as="h2" className="text-small font-medium text-muted">
        {title}
      </LoadingText>
      <StatTiles variant="card" columns={3}>
        {children}
      </StatTiles>
    </div>
  );
}

// Analytics while it loads: the page's own header, filters and number tiles in loading mode
// (DESIGN.md → Loading), then the chart, clip results and lists' shapes.
export default function Loading() {
  return (
    <LoadingProvider>
      <div className="flex flex-col gap-6">
        <div className="flex items-start justify-between gap-3 pt-2">
          <div className="flex min-w-0 flex-col gap-1.5">
            <LoadingText as="h1" className="flex items-center gap-2 text-page font-semibold">
              Analytics
              <InfoTip label="How we count">How we count.</InfoTip>
            </LoadingText>
            <div className="flex flex-wrap items-center gap-2">
              <LoadingText className="text-small text-muted">Updated just now</LoadingText>
              <SampleNotice />
            </div>
          </div>
          <AnalyticsActions />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 overflow-hidden pb-1 sm:flex-wrap">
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
          <LoadingText as="p" className="text-caption text-muted">
            Changes compare with 19 Sep – 18 Oct 2026
          </LoadingText>
        </div>

        <div className="flex flex-col gap-8">
          <section className="flex flex-col gap-4">
            <StatTiles variant="card">
              <StatTile size="md" backdrop={<Eye />} backdropColor="text-viz-blue" label="Views" value={1_100_000} format={COMPACT} delta={-12} />
              <StatTile size="md" backdrop={<Banknote />} backdropColor="text-brand-800 dark:text-viz-money" label="Spend" value={1615.9} format={DOLLARS} delta={-8.8} neutral />
              <StatPair className="col-span-2 lg:col-span-1">
                <StatTile size="md" backdrop={<Percent />} backdropColor="text-viz-orange" label="eCPM" value={1.47} format={DOLLARS} delta={3.5} />
                <StatTile size="md" glow label="CPM" value={1.5} format={DOLLARS} />
              </StatPair>
              <StatTile size="md" className="col-span-2 lg:col-span-1" backdrop={<Heart />} backdropColor="text-viz-pink" label="Engagement" value={6.2} suffix="%" delta={-3.4} />
            </StatTiles>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Group title="Cost">
                <StatTile label="Per engagement" value={0.02} format={DOLLARS} delta={7.3} />
                <StatTile label="Free views" value={120_700} format={COMPACT} />
                <StatTile label="Budget pace" value="Runs out 11 Dec" />
              </Group>
              <Group title="Clips">
                <StatTile label="Clips sent" value={24} delta={41} />
                <StatTile label="Views per clip" value={64_700} format={COMPACT} delta={45} />
                <StatTile label="Hit rate" value={100} suffix="%" />
              </Group>
            </div>
          </section>

          <section className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
              {/* The big chart card, built like the page's (AreaChart): title, the 36px number, controls, 260px plot, legend. */}
              <section className="flex min-w-0 flex-col gap-2 rounded-card bg-surface p-4 xl:col-span-2">
                <div className="flex w-full min-w-0 flex-col gap-3">
                  <div className="flex flex-col items-start gap-x-4 gap-y-3">
                    <div className="flex w-full min-w-0 flex-col gap-0.5">
                      <LoadingText as="div" className="text-sm text-muted">
                        Views
                      </LoadingText>
                      <div className="flex h-11 items-center gap-x-2 overflow-hidden whitespace-nowrap">
                        <LoadingText className="text-hero leading-none font-semibold">1.1M</LoadingText>
                      </div>
                    </div>
                    <div className="flex max-w-full min-w-0 flex-wrap items-center gap-2">
                      <LoadingButton>
                        <Tabs value="views">
                          <TabsList variant="segmented" aria-label="What the chart shows">
                            {["Views", "Likes", "Comments", "Shares", "Spend"].map((m) => (
                              <TabsTrigger key={m} value={m.toLowerCase()}>
                                {m}
                              </TabsTrigger>
                            ))}
                          </TabsList>
                        </Tabs>
                      </LoadingButton>
                      <LoadingButton>
                        <Tabs value="daily">
                          <TabsList variant="segmented" aria-label="Daily or running total">
                            <TabsTrigger value="daily">Daily</TabsTrigger>
                            <TabsTrigger value="cumulative">Total</TabsTrigger>
                          </TabsList>
                        </Tabs>
                      </LoadingButton>
                      <LoadingButton>
                        <Select value="day">
                          <SelectTrigger size="sm" aria-label="Group by" className="w-auto">
                            <SelectValue placeholder="By day" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="day">By day</SelectItem>
                          </SelectContent>
                        </Select>
                      </LoadingButton>
                    </div>
                  </div>
                  <SkeletonLine className="h-[16.25rem] w-full rounded-md" />
                </div>
                <LoadingText as="p" className="flex items-center gap-2 text-caption text-muted">
                  Earlier period
                </LoadingText>
              </section>
              <SkeletonCard className="items-center">
                <SkeletonLine className="h-4 w-28 self-start" />
                <SkeletonLine className="size-44 rounded-full" />
              </SkeletonCard>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {[0, 1].map((i) => (
              <SkeletonCard key={i}>
                <SkeletonLine className="h-4 w-28" />
                {Array.from({ length: 5 }, (_, j) => (
                  <SkeletonRow key={j} thumb={i === 0 ? "h-10 w-8" : "size-9 rounded-full"} />
                ))}
              </SkeletonCard>
            ))}
          </section>
        </div>
      </div>
    </LoadingProvider>
  );
}
