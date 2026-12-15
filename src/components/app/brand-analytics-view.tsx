"use client";

import { parseAsStringLiteral, useQueryStates } from "nuqs";
import { RANGE_PRESETS, type RangePreset } from "@/lib/date-range";
import { useMemo, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { AnalyticsActions } from "@/components/app/analytics-actions";
import { HeaderAction } from "@/components/app/header-action";
import { FILTER_GAP, PageHeader } from "@/components/app/page-header";
import { ClipDetailPanel } from "@/components/app/analytics-clip-panel";
import { DateRangePicker, dayMonth, spanLabel } from "@/components/app/date-range-picker";
import { EmptyState } from "@/components/app/empty-state";
import { SampleNotice } from "@/components/app/sample-notice";
import { Analytics, Banknote, Check, Clapperboard, ChevronDown, Eye, Heart, Megaphone, Percent, TrendDown, TrendUp } from "@/components/icons";
import { AreaChart } from "@/components/goodui/area-chart";
import { DonutChart } from "@/components/goodui/donut-chart";
import { COMPACT, DOLLARS, StatPair, StatTile, StatTiles } from "@/components/app/stat-tile";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CHART_METRICS, dataParams, type ChartMetric, viewParams, type VideoSort } from "@/lib/analytics-params";
import { type AnalyticsPageData, waitingOnly } from "@/lib/analytics-data";
import { ENGAGEMENT_FLOOR, filtersQuery } from "@/lib/analytics-lists";
import { autoGroup, change, cumulative, groupSeries, type SeriesGroup } from "@/lib/brand-analytics";
import { HIT_VIEWS } from "@/lib/brand-math";
import { formatCompact, formatUSD } from "@/lib/format";
import { cn } from "@/lib/utils";

const AnalyticsChart = dynamic(() => import("@/components/app/analytics-chart"), {
  ssr: false,
  loading: () => <Skeleton className="h-64 w-full rounded-inner sm:h-72" />,
});

const METRIC_LABEL: Record<ChartMetric, string> = { views: "Views", likes: "Likes", comments: "Comments", shares: "Shares", spend: "Spend" };
const SORT_LABEL: Record<VideoSort, string> = { views: "Most views", engagement: "Best engagement", cheapest: "Cheapest views" };
const pct = (share: number | null, digits = 1) => (share === null ? "—" : `${(share * 100).toFixed(digits)}%`);
const usd = (cents: number | null) => (cents === null ? "—" : formatUSD(Math.round(cents)));
/** Engagement is only ranked on clips with at least this many total views, so tiny posts don't top the list. */


/** Summary and previous-period keys behind each chart metric. */
const METRIC_KEY = { views: "views", likes: "likes", comments: "comments", shares: "shares", spend: "spentCents" } as const;
/** Each metric's colour (globals.css → Analytics colours); money keeps the brand yellow. */
const METRIC_COLOR: Record<ChartMetric, string> = { views: "var(--viz-blue)", likes: "var(--viz-pink)", comments: "var(--viz-violet)", shares: "var(--viz-orange)", spend: "var(--viz-money)" };
/** A change share (0.12) as the tile's percent (12), or nothing when there is no earlier period. */
/** No badge when there is no earlier period or nothing changed (a "0.0%" badge is noise). */
const deltaOf = (share: number | null) => (share === null || !Number.isFinite(share) || Math.abs(share) < 0.0005 ? undefined : share * 100);
const LIST = 5;

/**
 * Brand Analytics (docs/designs/brand-analytics.md): a marketer's report in three bands. The numbers
 * first, grouped (the four that matter, then Cost and Clips); then the charts; then the lists. Filters
 * that change the data reload it on the server (the old numbers dim meanwhile); chart and list
 * choices stay on this screen. Charts and tiles are GoodUI parts (src/components/goodui): numbers
 * roll in, sparklines and the big chart draw themselves, and the big chart can be scrubbed.
 */
export function BrandAnalyticsView({ data }: { data: AnalyticsPageData }) {
  const { pending, filters, setFilters } = useAnalyticsFilters();
  const [view, setView] = useQueryStates(viewParams, { history: "replace" });
  const s = data.summary;
  const prev = data.previous;
  const group: SeriesGroup = view.group ?? autoGroup(data.range.days);

  if (data.campaigns.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        <Header data={data} />
        <div className="rounded-card bg-surface">
          <EmptyState
            icon={<Analytics />}
            title="Your results will show here"
            description="Views, spend, what 1,000 views really cost, and your best clips and creators, once your first campaign is live."
            action={
              <Button variant="brand" asChild>
                <Link href="/b/campaigns/new">New campaign</Link>
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  const filterBar = <AnalyticsFilterBar data={data} filters={filters} setFilters={setFilters} />;

  const nothing = s.views === 0 && s.submissions === 0;
  // Only clips still waiting for review: on "Paid" every number would be zero, so say why instead.
  const waiting = nothing ? 0 : waitingOnly(s, filters.paid);

  return (
    <div className={cn("flex flex-col", FILTER_GAP)}>
      <Header data={data} filters={filterBar} />

      <div className={cn("flex flex-col gap-8 transition-opacity", pending && "pointer-events-none opacity-60")} aria-busy={pending}>
        {nothing ? (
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
        ) : waiting > 0 ? (
          <div className="rounded-card bg-surface">
            <EmptyState
              icon={<Clapperboard />}
              title={`${waiting} ${waiting === 1 ? "clip is" : "clips are"} waiting for you`}
              description="Views and spend count once you approve them."
              action={
                <Button asChild>
                  <Link href={filters.campaign === "all" ? "/b/submissions" : `/b/submissions?campaign=${encodeURIComponent(filters.campaign)}`}>Review clips</Link>
                </Button>
              }
            />
          </div>
        ) : (
          <>
            {/* 1 · The numbers: the four that matter most (eCPM beside its CPM), then Cost and Clips. */}
            <section aria-label="Numbers" className="flex flex-col gap-4">
              <StatTiles variant="card">
                <StatTile
                  size="md"
                  backdrop={<Eye />}
                  backdropColor="text-viz-blue"
                  label="Views"
                  info="Times people watched your clips, counted inside each clip's 30-day earning window. Rejected clips never count."
                  value={s.views}
                  format={COMPACT}
                  delta={deltaOf(change(s.views, prev?.views))}
                />
                <StatTile
                  size="md"
                  backdrop={<Banknote />}
                  backdropColor="text-brand-800 dark:text-viz-money"
                  label="Spend"
                  info="What you paid creators for these views, plus our 10% fee. Money for clips waiting for your review is shown separately."
                  value={s.spentCents / 100}
                  format={DOLLARS}
                  delta={deltaOf(change(s.spentCents, prev?.spentCents))}
                  neutral
                />
                <StatPair className="col-span-2 lg:col-span-1">
                  <StatTile
                    size="md"
                    backdrop={<Percent />}
                    backdropColor="text-viz-orange"
                    label="eCPM"
                    info="What 1,000 views really cost you: everything you spent, our fee included, divided by your views. Caps and free views bring it below your rate."
                    value={s.ecpmCents === null ? null : s.ecpmCents / 100}
                    format={DOLLARS}
                    delta={deltaOf(change(s.ecpmCents, prev?.ecpmCents))}
                    lowerIsBetter
                  />
                  <StatTile size="md" glow label="CPM" info="The rate you set per 1,000 views (when campaigns differ, the average weighted by views). eCPM sits below it when caps and free views save you money." value={s.cpmCents === null ? null : s.cpmCents / 100} format={DOLLARS} />
                </StatPair>
                <StatTile
                  size="md"
                  className="col-span-2 lg:col-span-1"
                  backdrop={<Heart />}
                  backdropColor="text-viz-pink"
                  label="Engagement"
                  info="Likes, comments and shares, out of every view TikTok counted on the same clips in this range. Most brand accounts on TikTok sit around 3.5–4.5%."
                  value={s.engagementRate === null ? null : Math.round(s.engagementRate * 1000) / 10}
                  format={{ maximumFractionDigits: 1 }}
                  suffix="%"
                  delta={deltaOf(change(s.engagementRate, prev?.engagementRate))}
                />
              </StatTiles>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <NumberGroup title="Cost">
                  <StatTile
                    label="Per engagement"
                    info="What one like, comment or share cost: spend divided by the likes, comments and shares gained in this range."
                    value={s.costPerEngagementCents === null ? null : Math.max(1, Math.round(s.costPerEngagementCents)) / 100}
                    format={DOLLARS}
                    delta={deltaOf(change(s.costPerEngagementCents, prev?.costPerEngagementCents))}
                    lowerIsBetter
                  />
                  <StatTile label="Free views" info="Views you got without paying: views a clip had before it reached your minimum, and views after it hit your cap per clip." value={s.freeViews} format={COMPACT} />
                  <StatTile label="Budget pace" info="When your budget left runs out if spending keeps the last 7 days' pace (waiting money included). It ignores the dates and filters above." value={data.pace?.runsOutOn ? `Runs out ${shortDate(data.pace.runsOutOn)}` : null} />
                </NumberGroup>
                <NumberGroup title="Clips">
                  <StatTile label="Clips sent" info="Clips creators sent in this range." value={s.submissions} delta={deltaOf(change(s.submissions, prev?.submissions))} neutral />
                  <StatTile
                    label="Views per clip"
                    info="Average counted views each approved clip brought in this range."
                    value={s.viewsPerApprovedClip}
                    format={COMPACT}
                    delta={s.approvedClips >= 5 ? deltaOf(change(s.viewsPerApprovedClip, prev?.viewsPerApprovedClip)) : undefined}
                  />
                  <StatTile
                    label="Hit rate"
                    info={`Approved clips that passed ${formatCompact(HIT_VIEWS)} views, about what a typical approved clip gets.`}
                    value={s.hitRate === null ? null : Math.round(s.hitRate * 100)}
                    suffix="%"
                    delta={s.approvedClips >= 5 ? deltaOf(change(s.hitRate, prev?.hitRate)) : undefined}
                  />
                </NumberGroup>
              </div>
            </section>

            {/* 2 · The charts: the big one over time, what happened to the clips, posts per day. */}
            <section aria-label="Charts" className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                <OverTime data={data} metric={view.metric} mode={view.mode} group={group} onView={setView} />
                <ClipResults data={data} />
              </div>
              <PostsCard data={data} mode={view.mode} group={group} />
            </section>

            {/* 3 · The lists: best clips and creators, five each, more on request. */}
            <section aria-label="What's working" className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <TopVideos data={data} sort={view.vsort} onSort={(vsort) => setView({ vsort: vsort === "views" ? null : vsort })} onOpen={(clip) => setView({ clip }, { history: "push" })} />
              <TopCreators data={data} />
            </section>

            {data.byCampaign && data.byCampaign.length > 1 && (
              <section aria-label="By campaign" className="flex flex-col gap-3">
                <h2 className="text-section font-semibold">By campaign</h2>
                <ByCampaign rows={data.byCampaign} />
              </section>
            )}
          </>
        )}
      </div>

      <ClipDetailPanel clipId={view.clip} onClose={() => setView({ clip: null })} />
    </div>
  );
}

/** The Analytics filters in the address. Data keys reload the slice on the server, dimming the page meanwhile. */
export function useAnalyticsFilters(defaultRange: RangePreset = "30d") {
  const [pending, startTransition] = useTransition();
  const [filters, setFilters] = useQueryStates({ ...dataParams, range: parseAsStringLiteral(RANGE_PRESETS).withDefault(defaultRange) }, { shallow: false, startTransition, history: "replace" });
  return { pending, filters, setFilters };
}
type Filters = ReturnType<typeof useAnalyticsFilters>;

/** Campaign, paid, platforms and dates: one row (sideways scroll on phones), shared by Analytics and its full lists. */
export function AnalyticsFilterBar({
  data,
  filters,
  setFilters,
  defaultRange = "30d",
  compare = true,
}: {
  data: AnalyticsPageData;
  filters: Filters["filters"];
  setFilters: Filters["setFilters"];
  /** The page's own default (left out of the address). */
  defaultRange?: RangePreset;
  /** Lists have nothing to compare with. */
  compare?: boolean;
}) {
  return (
    <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 @4xl/page-header:justify-end @4xl/page-header:pb-0 [&::-webkit-scrollbar]:hidden">
      <CampaignPicker data={data} value={filters.campaign} onChange={(campaign) => setFilters({ campaign: campaign === "all" ? null : campaign })} />
      <Tabs value={filters.paid} onValueChange={(paid) => setFilters({ paid: paid === "paid" ? null : (paid as "pending") })}>
        <TabsList variant="segmented" aria-label="Which clips count">
          <TabsTrigger value="paid">Paid</TabsTrigger>
          <TabsTrigger value="pending">Paid + pending</TabsTrigger>
        </TabsList>
      </Tabs>
      {data.platformsUsed.length > 1 && <PlatformChips data={data} value={filters.platforms} onChange={(platforms) => setFilters({ platforms })} />}
      <DateRangePicker
        today={data.today}
        firstDay={data.range.allTime ? data.range.from : undefined}
        value={{ range: filters.range, from: filters.from, to: filters.to, compare: filters.compare }}
        onChange={(v) => setFilters({ range: v.range === defaultRange ? null : v.range, from: v.range === "custom" ? v.from : null, to: v.range === "custom" ? v.to : null, compare: v.compare === "previous" ? null : v.compare })}
        compare={compare}
      />
    </div>
  );
}

/** A titled group of small number tiles ("Cost", "Clips"). */
function NumberGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <h2 className="text-small font-medium text-muted">{title}</h2>
      <StatTiles variant="card" columns={3}>
        {children}
      </StatTiles>
    </div>
  );
}

type ChartProps = { data: AnalyticsPageData; metric: ChartMetric; mode: "daily" | "cumulative"; group: SeriesGroup; onView: ReturnType<typeof useQueryStates<typeof viewParams>>[1] };

/** The big chart (GoodUI AreaChart): the page's one 36px number, which rolls as you scrub; the earlier period dashed behind. */
function OverTime({ data, metric, mode, group, onView }: ChartProps) {
  const k = METRIC_KEY[metric];
  const money = metric === "spend";
  const { points, compare } = useMemo(() => {
    const pick = (series: typeof data.series) => (mode === "cumulative" ? cumulative(series) : groupSeries(series, group));
    const main = pick(data.series);
    // The earlier period is drawn day for day; weeks and months don't line up, so only on days.
    const before = data.compareSeries && (mode === "cumulative" || group === "day") ? pick(data.compareSeries) : null;
    const v = (n: number) => (money ? n / 100 : n);
    return {
      points: main.map((p) => ({ label: dayMonth(p.day), value: v(p[k]) })),
      compare: before && before.length >= main.length ? main.map((_, i) => v(before[i]?.[k] ?? 0)) : undefined,
    };
  }, [data, k, mode, group, money]);
  return (
    <section aria-label="Over time" className="flex min-w-0 flex-col gap-2 rounded-card bg-surface p-4 xl:col-span-2">
      <AreaChart
        key={`${metric}-${mode}-${group}`}
        title={mode === "cumulative" ? `${METRIC_LABEL[metric]}, running total` : METRIC_LABEL[metric]}
        data={points}
        compare={compare}
        headline={mode === "cumulative" ? "last" : "total"}
        showChange={false}
        headlineExtra={<DeltaLine share={change(data.summary[k], data.previous?.[k])} text={null} neutral={money} />}
        color={METRIC_COLOR[metric]}
        format={money ? DOLLARS : COMPACT}
        formatValue={(n) => (money ? formatUSD(Math.round(n * 100)) : formatCompact(n))}
        height={260}
        grain={false}
        controls={
          <>
            <Tabs value={metric} onValueChange={(m) => onView({ metric: m === "views" ? null : (m as ChartMetric) })} className="max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <TabsList variant="segmented" aria-label="What the chart shows">
                {CHART_METRICS.map((m) => (
                  <TabsTrigger key={m} value={m}>
                    {METRIC_LABEL[m]}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
            <Tabs value={mode} onValueChange={(m) => onView({ mode: m === "daily" ? null : (m as "cumulative") })}>
              <TabsList variant="segmented" aria-label="Daily or running total">
                <TabsTrigger value="daily">Daily</TabsTrigger>
                <TabsTrigger value="cumulative">Total</TabsTrigger>
              </TabsList>
            </Tabs>
            {/* Always in place (no shift when switching to Total); muted there, as a running total has no grouping. */}
            {data.range.days > 14 && (
              <Select value={group} onValueChange={(g) => onView({ group: g as SeriesGroup })} disabled={mode === "cumulative"}>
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
      {/* Keeps its line even when there's no earlier period to draw (weeks, months), so the card never resizes. */}
      <p className={cn("flex items-center gap-2 text-caption text-muted", !compare && "invisible")} aria-hidden={!compare}>
        <span aria-hidden className="w-4 border-t border-dashed border-muted" />
        Earlier period
      </p>
      {data.compareNote && <p className="text-caption text-muted">{data.compareNote}</p>}
    </section>
  );
}

/** What happened to the clips creators sent (GoodUI DonutChart), with how fast you decide. */
function ClipResults({ data }: { data: AnalyticsPageData }) {
  const sp = data.summary.submissionsSplit;
  return (
    <section aria-label="Clip results" className="flex min-w-0 flex-col gap-4 rounded-card bg-surface p-4">
      <h2 className="text-subhead font-semibold">Clip results</h2>
      <DonutChart
        title="Clips sent"
        data={[
          { label: "Approved", value: sp.approved, color: "var(--success)" },
          { label: "Waiting", value: sp.waiting, color: "var(--warning)" },
          { label: "Rejected", value: sp.rejected, color: "var(--danger)" },
        ]}
        size={180}
        thickness={22}
        legend="bottom"
        className="flex-1 justify-center"
      />
    </section>
  );
}

function Header({ data, filters }: { data: AnalyticsPageData; filters?: React.ReactNode }) {
  const hours = data.lastReadAt ? Math.max(0, Math.round((Date.parse(data.now) - Date.parse(data.lastReadAt)) / 3_600_000)) : null;
  return (
    <>
      <PageHeader
        title="Analytics"
        info="Every number comes from TikTok (views, likes, comments, shares, read a few times a day) or from Clippifi (approvals, spend, our 10% fee). Views count inside each clip's 30-day earning window; rejected clips never count; fraud-removed views come off. Spend lands on the day the views happened, so past days can grow as you approve clips."
        aside={filters}
      >
        {/* TikTok is read a few times a day, so the time of the last read stays in view. */}
        {hours !== null && <span className="text-small text-muted">Updated {hours === 0 ? "just now" : `${hours}h ago`}</span>}
        <SampleNotice />
      </PageHeader>
      <HeaderAction>
        <AnalyticsActions data={data} />
      </HeaderAction>
    </>
  );
}

const shortDate = (day: string) => dayMonth(day);

type Delta = { share: number | null; text: string | null; neutral?: boolean; lowerIsBetter?: boolean };

function DeltaLine({ share, text, neutral, lowerIsBetter, onDark }: Delta & { onDark?: boolean }) {
  if (share === null || !Number.isFinite(share) || Math.abs(share) < 0.0005) return null;
  const up = share >= 0;
  const good = neutral ? null : lowerIsBetter ? !up : up;
  const Icon = up ? TrendUp : TrendDown;
  return (
    <span className={cn("inline-flex items-center gap-1 font-medium", onDark ? "text-background/80" : good === true ? "text-success-soft-foreground" : good === false ? "text-danger" : "text-foreground")}>
      <Icon className="size-3.5" />
      {Math.abs(share * 100).toFixed(Math.abs(share) < 0.1 ? 1 : 0)}%
      {text && <span className="font-normal text-muted">{text}</span>}
    </span>
  );
}

function CampaignPicker({ data, value, onChange }: { data: AnalyticsPageData; value: string; onChange: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const current = data.campaigns.find((c) => c.id === value);
  const pickItem = (id: string) => {
    onChange(id);
    setOpen(false);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" className="max-w-64 shrink-0">
          <Megaphone />
          <span className="truncate">{current?.title ?? "All campaigns"}</span>
          <ChevronDown className="size-3.5 text-muted" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 p-0">
        <Command>
          {data.campaigns.length > 8 && <CommandInput placeholder="Search campaigns" />}
          <CommandList>
            <CommandEmpty>No campaign found.</CommandEmpty>
            <CommandGroup>
              <CommandItem value="all campaigns" onSelect={() => pickItem("all")}>
                <span className="flex-1">All campaigns</span>
                {!current && <Check className="size-4" />}
              </CommandItem>
              {data.campaigns.map((c) => (
                <CommandItem key={c.id} value={c.title} onSelect={() => pickItem(c.id)}>
                  <span className="flex-1 truncate">{c.title}</span>
                  {c.status === "ended" && <span className="text-caption text-muted">Ended</span>}
                  {current?.id === c.id && <Check className="size-4" />}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

type PlatformKey = "tiktok" | "instagram" | "youtube";
function PlatformChips({ data, value, onChange }: { data: AnalyticsPageData; value: PlatformKey[] | null; onChange: (v: PlatformKey[] | null) => void }) {
  const on: PlatformKey[] = value ?? data.platformsUsed;
  return (
    <div className="flex shrink-0 gap-1 rounded-3xl bg-fill p-1" role="group" aria-label="Platforms">
      {data.platformsUsed.map((p) => {
        const active = on.includes(p);
        return (
          <button
            key={p}
            type="button"
            aria-pressed={active}
            disabled={active && on.length === 1}
            onClick={() => {
              const next = active ? on.filter((x) => x !== p) : [...on, p];
              onChange(next.length === data.platformsUsed.length ? null : next);
            }}
            className={cn("rounded-full px-3 py-1 text-small font-medium capitalize transition-colors", active ? "bg-segment shadow-surface" : "text-muted")}
          >
            {p === "tiktok" ? "TikTok" : p === "youtube" ? "YouTube" : "Instagram"}
          </button>
        );
      })}
    </div>
  );
}

export function Cover({ hue }: { hue: number }) {
  return <span aria-hidden className="h-11 w-8 shrink-0 rounded-thumb" style={{ backgroundImage: `linear-gradient(160deg, hsl(${hue} 55% 30%), hsl(${hue + 30} 65% 55%))` }} />;
}

const AVATAR_TONES = ["bg-viz-blue", "bg-viz-pink", "bg-viz-violet", "bg-viz-orange", "bg-success"];
const initials = (name: string) => name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

/** Top creators as a ranked bar list: who brought the views, and at what cost and engagement. */
function TopCreators({ data }: { data: AnalyticsPageData }) {
  const rows = data.creators.slice(0, LIST);
  const top = Math.max(1, ...data.creators.map((c) => c.views));
  const single = data.campaigns.find((c) => c.id === data.filters.campaign);
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);
  return (
    <section aria-label="Top creators" className="flex flex-col gap-3 rounded-card bg-surface p-4">
      <header className="flex items-start justify-between gap-3">
        <h2 className="text-subhead font-semibold">Top creators</h2>
        {single && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              navigator.clipboard
                .writeText(`${window.location.origin}/c/campaigns/${single.id}`)
                .then(() => setCopied("yes"))
                .catch(() => setCopied("no"));
            }}
          >
            {copied === "yes" ? "Copied" : copied === "no" ? "Couldn't copy" : "Copy campaign link"}
          </Button>
        )}
      </header>
      <ol className="flex flex-col gap-1">
        {rows.map((c, i) => (
          <li key={c.handle} className="flex items-center gap-3 rounded-inner px-1 py-2">
            <span aria-hidden className={cn("flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white", AVATAR_TONES[i % AVATAR_TONES.length])}>
              {initials(c.name)}
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="flex items-baseline justify-between gap-3">
                <span className="truncate text-small font-medium">
                  {c.name} <span className="font-normal text-muted">@{c.handle}</span>
                </span>
                <span className="shrink-0 text-small font-semibold tabular-nums">{formatCompact(c.views)}</span>
              </span>
              <span className="h-1.5 overflow-hidden rounded-full bg-default">
                <span className={cn("block h-full rounded-full", AVATAR_TONES[i % AVATAR_TONES.length])} style={{ width: `${Math.max(2, (c.views / top) * 100)}%` }} />
              </span>
            </span>
          </li>
        ))}
      </ol>
      {data.creators.length > LIST && (
        <Button variant="secondary" size="sm" className="self-start" asChild>
          <Link href={`/b/creators${filtersQuery(data.filters, "all")}`}>See all {data.creators.length}</Link>
        </Button>
      )}
    </section>
  );
}

function TopVideos({ data, sort, onSort, onOpen }: { data: AnalyticsPageData; sort: VideoSort; onSort: (s: VideoSort) => void; onOpen: (id: string) => void }) {
  const sorted = useMemo(() => {
    const v = [...data.videos];
    if (sort === "engagement") {
      const rank = (c: (typeof v)[number]) => (c.totalViews >= ENGAGEMENT_FLOOR && c.engagementRate !== null ? c.engagementRate : -1);
      v.sort((a, b) => rank(b) - rank(a));
    } else if (sort === "cheapest") {
      const rank = (c: (typeof v)[number]) => c.ecpmCents ?? Infinity;
      v.sort((a, b) => rank(a) - rank(b));
    }
    return v;
  }, [data.videos, sort]);
  const rows = sorted.slice(0, LIST);
  // The full list opens on the same filters and the same order.
  const query = filtersQuery(data.filters);
  const seeAll = `/b/analytics/clips${query}${sort === "views" ? "" : `${query ? "&" : "?"}sort=${sort}`}`;
  return (
    <section aria-label="Top videos" className="flex flex-col gap-3 rounded-card bg-surface p-4">
      <header className="flex items-start justify-between gap-3">
        <h2 className="text-subhead font-semibold">Top videos</h2>
        <Select value={sort} onValueChange={(v) => onSort(v as VideoSort)}>
          <SelectTrigger size="sm" aria-label="Sort videos" className="w-auto">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end">
            {(Object.keys(SORT_LABEL) as VideoSort[]).map((k) => (
              <SelectItem key={k} value={k}>
                {SORT_LABEL[k]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </header>
      <ul className="flex flex-col gap-1">
        {rows.map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => onOpen(c.id)} className="flex w-full items-center gap-3 rounded-inner px-1 py-2 text-left transition-colors hover:bg-surface-secondary">
              <Cover hue={c.coverHue} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-small font-medium">{c.title}</span>
                <span className="flex items-center gap-1.5 truncate text-caption text-muted">
                  {c.creatorName}
                  {c.removed && <span className="rounded-full bg-default px-1.5 py-0.5 text-fine font-medium">Post removed</span>}
                  {c.outcome === "waiting" && <span className="rounded-full bg-default px-1.5 py-0.5 text-fine font-medium">Waiting</span>}
                </span>
              </span>
              <span className="flex shrink-0 flex-col items-end">
                <span className="text-small font-semibold tabular-nums">{formatCompact(c.views)}</span>
                <span className="text-caption text-muted tabular-nums">
                  {sort === "cheapest" ? `${usd(c.ecpmCents)} eCPM` : c.totalViews >= ENGAGEMENT_FLOOR ? `${pct(c.engagementRate)} eng.` : "—"}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {data.videos.length > LIST && (
        <Button variant="secondary" size="sm" className="self-start" asChild>
          <Link href={seeAll}>See all {data.videos.length}</Link>
        </Button>
      )}
    </section>
  );
}

/** Posts per day (or week, month, running total), in the same grouping as the big chart. */
function PostsCard({ data, mode, group }: { data: AnalyticsPageData; mode: "daily" | "cumulative"; group: SeriesGroup }) {
  const points = useMemo(() => (mode === "cumulative" ? cumulative(data.series) : groupSeries(data.series, group)).map((p) => ({ day: p.day, value: p.posts })), [data.series, mode, group]);
  return (
    <section aria-label="Posts" className="flex flex-col gap-3 rounded-card bg-surface p-4">
      <h2 className="text-subhead font-semibold">{mode === "cumulative" ? "Posts, running total" : `Posts per ${group}`}</h2>
      <AnalyticsChart data={points} label="Posts" kind={mode === "cumulative" ? "area" : "bar"} className="h-36 sm:h-40" />
    </section>
  );
}

function ByCampaign({ rows }: { rows: NonNullable<AnalyticsPageData["byCampaign"]> }) {
  return (
    <section aria-label="By campaign" className="flex flex-col rounded-card bg-surface">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[44rem] text-small">
          <thead className="text-caption text-muted">
            <tr className="border-b border-separator">
              <th className="px-4 py-2 text-left font-medium sm:px-5">Campaign</th>
              <th className="px-2 py-2 text-right font-medium">Views</th>
              <th className="px-2 py-2 text-right font-medium">Spend</th>
              <th className="px-2 py-2 text-right font-medium">eCPM</th>
              <th className="px-2 py-2 text-right font-medium">Engagement</th>
              <th className="px-2 py-2 text-right font-medium">Clips</th>
              <th className="w-40 px-4 py-2 text-left font-medium sm:px-5">Budget used</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-separator">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-2.5 sm:px-5">
                  <Link href={`/b/campaigns/${r.id}`} className="font-medium underline-offset-4 hover:underline">
                    {r.title}
                  </Link>
                  {r.status === "ended" && <span className="ms-2 text-caption text-muted">Ended</span>}
                </td>
                <td className="px-2 py-2.5 text-right font-medium tabular-nums">{formatCompact(r.views)}</td>
                <td className="px-2 py-2.5 text-right tabular-nums">{formatUSD(r.spentCents)}</td>
                <td className="px-2 py-2.5 text-right tabular-nums">{usd(r.ecpmCents)}</td>
                <td className="px-2 py-2.5 text-right tabular-nums">{pct(r.engagementRate)}</td>
                <td className="px-2 py-2.5 text-right tabular-nums">{r.clips}</td>
                <td className="px-4 py-2.5 sm:px-5">
                  {r.budgetUsed === null ? (
                    "—"
                  ) : (
                    <span className="flex items-center gap-2">
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-default">
                        <span className="block h-full rounded-full bg-brand" style={{ width: `${Math.max(2, r.budgetUsed * 100)}%` }} />
                      </span>
                      <span className="w-10 text-right text-caption tabular-nums">{Math.round(r.budgetUsed * 100)}%</span>
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

