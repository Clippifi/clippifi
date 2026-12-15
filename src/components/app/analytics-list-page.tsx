"use client";

import { useQueryStates } from "nuqs";
import Link from "next/link";
import { ClipDetailPanel } from "@/components/app/analytics-clip-panel";
import { ClipsList } from "@/components/app/analytics-lists";
import { AnalyticsFilterBar, useAnalyticsFilters } from "@/components/app/brand-analytics-view";
import { spanLabel } from "@/components/app/date-range-picker";
import { EmptyState } from "@/components/app/empty-state";
import { FILTER_GAP, PageHeader } from "@/components/app/page-header";
import { SampleNotice } from "@/components/app/sample-notice";
import { Analytics, ArrowLeft } from "@/components/icons";
import { Button } from "@/components/ui/button";
import type { AnalyticsPageData } from "@/lib/analytics-data";
import { filtersQuery } from "@/lib/analytics-lists";
import { viewParams } from "@/lib/analytics-params";
import { cn } from "@/lib/utils";

/**
 * All clips, the full list behind Analytics' Top videos (docs/designs/brand-analytics.md §8, 2b): the
 * same filters as Analytics, carried both ways, then search, sort and pages over every clip in them.
 * (Creators have their own page in the nav: /b/creators.)
 */
export function AnalyticsListPage({ data }: { data: AnalyticsPageData }) {
  const { pending, filters, setFilters } = useAnalyticsFilters();
  const [{ clip }, setView] = useQueryStates({ clip: viewParams.clip }, { history: "replace" });
  const query = filtersQuery(data.filters);
  const empty = data.videos.length === 0;

  return (
    <div className={cn("flex flex-col", FILTER_GAP)}>
      <div className="flex flex-col gap-2">
        <Link href={`/b/analytics${query}`} className="tap-target flex w-fit items-center gap-1.5 text-small font-medium text-muted hover:text-foreground">
          <ArrowLeft className="size-4" />
          Analytics
        </Link>
        <PageHeader title="All clips" aside={data.campaigns.length > 0 ? <AnalyticsFilterBar data={data} filters={filters} setFilters={setFilters} /> : undefined}>
          <SampleNotice />
        </PageHeader>
      </div>

      <div className={cn("transition-opacity", pending && "pointer-events-none opacity-60")} aria-busy={pending}>
        {data.campaigns.length === 0 ? (
          <div className="rounded-card bg-surface">
            <EmptyState
              icon={<Analytics />}
              title="Your clips will show here"
              description="Once your first campaign is live."
              action={
                <Button variant="brand" asChild>
                  <Link href="/b/campaigns/new">New campaign</Link>
                </Button>
              }
            />
          </div>
        ) : empty ? (
          <div className="rounded-card bg-surface">
            <EmptyState
              icon={<Analytics />}
              title={data.range.allTime ? "Creators are joining" : "Nothing in this range"}
              description={data.range.allTime ? "Clips show here once creators post them." : `No clips counted between ${spanLabel(data.range.from, data.range.to)}.`}
              action={
                data.range.allTime ? undefined : (
                  <Button variant="outline" onClick={() => setFilters({ range: "all", from: null, to: null })}>
                    Show all time
                  </Button>
                )
              }
            />
          </div>
        ) : (
          <ClipsList
            rows={data.videos}
            campaignTitles={data.filters.campaign === "all" ? new Map(data.campaigns.map((c) => [c.id, c.title])) : undefined}
            onOpen={(id) => setView({ clip: id }, { history: "push" })}
            resetKey={query}
          />
        )}
      </div>

      <ClipDetailPanel clipId={clip} onClose={() => setView({ clip: null })} />
    </div>
  );
}
