"use client";

import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import Link from "next/link";
import { useMemo } from "react";
import { Cover } from "@/components/app/brand-analytics-view";
import { DateRangePicker, dayMonth, spanLabel } from "@/components/app/date-range-picker";
import { EmptyState } from "@/components/app/empty-state";
import { FILTER_GAP, PageHeader } from "@/components/app/page-header";
import { InstagramIcon, TikTokIcon, YouTubeIcon } from "@/components/app/platform-icons";
import { SampleNotice } from "@/components/app/sample-notice";
import { COMPACT, DOLLARS, StatTile, StatTiles } from "@/components/app/stat-tile";
import { AreaChart } from "@/components/goodui/area-chart";
import { Analytics, Banknote, CheckCircle, Clapperboard, Eye } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { autoGroup, cumulative, groupSeries, type SeriesGroup } from "@/lib/brand-analytics";
import { type CreatorClipInput, creatorAnalytics } from "@/lib/creator-analytics";
import { RANGE_PRESETS } from "@/lib/date-range";
import { formatCompact, formatUSD } from "@/lib/format";
import type { Platform } from "@/lib/sample-data";
import { cn } from "@/lib/utils";

const METRICS = ["views", "likes", "comments", "shares", "earned"] as const;
type Metric = (typeof METRICS)[number];
const METRIC_LABEL: Record<Metric, string> = { views: "Views", likes: "Likes", comments: "Comments", shares: "Shares", earned: "Earned" };
const METRIC_KEY = { views: "views", likes: "likes", comments: "comments", shares: "shares", earned: "spentCents" } as const;
const METRIC_COLOR: Record<Metric, string> = { views: "var(--viz-blue)", likes: "var(--viz-pink)", comments: "var(--viz-violet)", shares: "var(--viz-orange)", earned: "var(--viz-money)" };
const PLATFORM_ICON: Record<Platform, (p: React.SVGProps<SVGSVGElement>) => React.JSX.Element> = { tiktok: TikTokIcon, instagram: InstagramIcon, youtube: YouTubeIcon };
const PLATFORM_LABEL: Record<Platform, string> = { tiktok: "TikTok", instagram: "Instagram", youtube: "YouTube" };
const LIST = 5;

// Everything this page shows lives in the address (CLAUDE.md state rule): Back, reload and links keep it.
const params = {
  range: parseAsStringLiteral(RANGE_PRESETS).withDefault("30d"),
  from: parseAsString,
  to: parseAsString,
  platform: parseAsStringLiteral(["tiktok", "instagram", "youtube"] as const),
  metric: parseAsStringLiteral(METRICS).withDefault("views"),
  mode: parseAsStringLiteral(["daily", "cumulative"] as const).withDefault("daily"),
  group: parseAsStringLiteral(["day", "week", "month"] as const),
};

/**
 * Creator Analytics: how your own clips are doing. Platform and dates on top, then four numbers
 * (Views, Earned, Clips sent, Approved), the chart, and your top clips. Earned counts approved clips
 * only; money still waiting for a brand's review lives on Earnings.
 */
export function CreatorAnalyticsView({ clips, campaignTitles, today }: { clips: CreatorClipInput[]; campaignTitles: Record<string, string>; today: string }) {
  const [q, set] = useQueryStates(params, { history: "replace" });
  const data = useMemo(
    () => creatorAnalytics(clips, { range: q.range, from: q.from, to: q.to, platforms: q.platform ? [q.platform] : null }, today),
    [clips, q.range, q.from, q.to, q.platform, today],
  );
  const s = data.summary;
  const group: SeriesGroup = q.group ?? autoGroup(data.range.days);
  const nothing = s.views === 0 && s.sent === 0;

  const filters = (
    <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 @4xl/page-header:justify-end @4xl/page-header:pb-0 [&::-webkit-scrollbar]:hidden">
      {data.platformsUsed.length > 1 && (
        <Tabs value={q.platform ?? "all"} onValueChange={(v) => set({ platform: v === "all" ? null : (v as Platform) })}>
          <TabsList variant="segmented" aria-label="Platform">
            <TabsTrigger value="all">All</TabsTrigger>
            {data.platformsUsed.map((p) => {
              const Icon = PLATFORM_ICON[p];
              return (
                <TabsTrigger key={p} value={p} aria-label={PLATFORM_LABEL[p]} title={PLATFORM_LABEL[p]}>
                  <Icon className="size-4" />
                </TabsTrigger>
              );
            })}
          </TabsList>
        </Tabs>
      )}
      <DateRangePicker
        compare={false}
        today={today}
        firstDay={data.range.allTime ? data.range.from : undefined}
        value={{ range: q.range, from: q.from, to: q.to, compare: "off" }}
        onChange={(v) => set({ range: v.range === "30d" ? null : v.range, from: v.range === "custom" ? v.from : null, to: v.range === "custom" ? v.to : null })}
      />
    </div>
  );

  return (
    <div className={cn("flex flex-col", FILTER_GAP)}>
      <PageHeader title="Analytics" aside={data.hasClips ? filters : undefined}>
        <SampleNotice />
      </PageHeader>

      {!data.hasClips ? (
        <div className="rounded-card bg-surface">
          <EmptyState
            icon={<Analytics />}
            title="Your results show here"
            description="Join a campaign and post your first clip."
            action={
              <Button asChild>
                <Link href="/c/campaigns">Find a campaign</Link>
              </Button>
            }
          />
        </div>
      ) : nothing ? (
        <div className="rounded-card bg-surface">
          <EmptyState
            icon={<Analytics />}
            title="Nothing in this range"
            description={`No views or clips between ${spanLabel(data.range.from, data.range.to)}.`}
            action={
              <Button variant="outline" onClick={() => set({ range: "all", from: null, to: null })}>
                Show all time
              </Button>
            }
          />
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <StatTiles variant="card">
            <StatTile size="md" backdrop={<Eye />} backdropColor="text-viz-blue" label="Views" info="Times people watched your clips in these dates. Rejected clips don't count." value={s.views} format={COMPACT} />
            <StatTile
              size="md"
              backdrop={<Banknote />}
              backdropColor="text-brand-800 dark:text-viz-money"
              label="Earned"
              info="What your approved clips earned in these dates. Money waiting for a brand's review is on Earnings."
              value={s.earnedCents / 100}
              format={DOLLARS}
            />
            <StatTile size="md" backdrop={<Clapperboard />} backdropColor="text-viz-orange" label="Clips sent" info="Clips you sent in these dates." value={s.sent} />
            <StatTile size="md" backdrop={<CheckCircle />} backdropColor="text-viz-pink" label="Approved" info="Of the clips you sent in these dates, how many brands approved." value={s.approved} />
          </StatTiles>

          <OverTime data={data} metric={q.metric} mode={q.mode} group={group} onMetric={(m) => set({ metric: m === "views" ? null : m })} onMode={(m) => set({ mode: m === "daily" ? null : m })} onGroup={(g) => set({ group: g })} />

          <section aria-label="Top clips" className="flex flex-col gap-3 rounded-card bg-surface p-4">
            <header className="flex items-center justify-between gap-3">
              <h2 className="text-subhead font-semibold">Top clips</h2>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/c/clips">See all</Link>
              </Button>
            </header>
            <ul className="flex flex-col gap-1">
              {data.clips.slice(0, LIST).map((c) => (
                <li key={c.id} className="flex items-center gap-3 rounded-inner px-1 py-2">
                  <Cover hue={c.coverHue} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-small font-medium">{c.title}</span>
                    <span className="truncate text-caption text-muted">{campaignTitles[c.campaignId] ?? "Campaign"}</span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end">
                    <span className="text-small font-semibold tabular-nums">{formatCompact(c.rangeViews)}</span>
                    <span className="text-caption text-success-soft-foreground tabular-nums">{formatUSD(c.rangeEarnedCents)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}

function OverTime({
  data,
  metric,
  mode,
  group,
  onMetric,
  onMode,
  onGroup,
}: {
  data: ReturnType<typeof creatorAnalytics>;
  metric: Metric;
  mode: "daily" | "cumulative";
  group: SeriesGroup;
  onMetric: (m: Metric) => void;
  onMode: (m: "daily" | "cumulative") => void;
  onGroup: (g: SeriesGroup) => void;
}) {
  const k = METRIC_KEY[metric];
  const money = metric === "earned";
  const points = useMemo(() => {
    const series = mode === "cumulative" ? cumulative(data.series) : groupSeries(data.series, group);
    return series.map((p) => ({ label: dayMonth(p.day), value: money ? p[k] / 100 : p[k] }));
  }, [data.series, k, mode, group, money]);
  return (
    <section aria-label="Over time" className="flex min-w-0 flex-col gap-2 rounded-card bg-surface p-4">
      <AreaChart
        key={`${metric}-${mode}-${group}`}
        title={mode === "cumulative" ? `${METRIC_LABEL[metric]}, running total` : METRIC_LABEL[metric]}
        data={points}
        headline={mode === "cumulative" ? "last" : "total"}
        showChange={false}
        color={METRIC_COLOR[metric]}
        format={money ? DOLLARS : COMPACT}
        formatValue={(n) => (money ? formatUSD(Math.round(n * 100)) : formatCompact(n))}
        height={260}
        grain={false}
        controls={
          <>
            <Tabs value={metric} onValueChange={(m) => onMetric(m as Metric)} className="max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <TabsList variant="segmented" aria-label="What the chart shows">
                {METRICS.map((m) => (
                  <TabsTrigger key={m} value={m}>
                    {METRIC_LABEL[m]}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
            <Tabs value={mode} onValueChange={(m) => onMode(m as "daily" | "cumulative")}>
              <TabsList variant="segmented" aria-label="Daily or running total">
                <TabsTrigger value="daily">Daily</TabsTrigger>
                <TabsTrigger value="cumulative">Total</TabsTrigger>
              </TabsList>
            </Tabs>
            {data.range.days > 14 && (
              <Select value={group} onValueChange={(g) => onGroup(g as SeriesGroup)} disabled={mode === "cumulative"}>
                <SelectTrigger size="sm" aria-label="Group by" className="w-auto" title={mode === "cumulative" ? "Grouping applies to Daily" : undefined}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="day">By day</SelectItem>
                  <SelectItem value="week">By week</SelectItem>
                  <SelectItem value="month">By month</SelectItem>
                </SelectContent>
              </Select>
            )}
          </>
        }
      />
    </section>
  );
}
