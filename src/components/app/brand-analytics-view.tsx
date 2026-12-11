"use client";

import { useQueryStates } from "nuqs";
import { useMemo, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ClipDetailPanel } from "@/components/app/analytics-clip-panel";
import { DateRangePicker, dayMonth, spanLabel } from "@/components/app/date-range-picker";
import { EmptyState } from "@/components/app/empty-state";
import { InfoTip } from "@/components/app/info-tip";
import { SampleNotice } from "@/components/app/sample-notice";
import { Analytics, Check, ChevronDown, Megaphone, TrendDown, TrendUp } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { dataParams, type ChartMetric, viewParams, type VideoSort } from "@/lib/analytics-params";
import type { AnalyticsPageData } from "@/lib/analytics-data";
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
const TOP = 10;
/** Engagement is only ranked on clips with at least this many total views, so tiny posts don't top the list. */
const ENGAGEMENT_FLOOR = 1_000;

/**
 * Brand Analytics (docs/designs/brand-analytics.md, layout A): one long page a marketer reads top
 * to bottom. Filters that change the data reload it on the server (the old numbers dim meanwhile);
 * chart and list choices stay on this screen. Look: coss ui recipes on our parts.
 */
export function BrandAnalyticsView({ data }: { data: AnalyticsPageData }) {
  const [pending, startTransition] = useTransition();
  const [filters, setFilters] = useQueryStates(dataParams, { shallow: false, startTransition, history: "replace" });
  const [view, setView] = useQueryStates(viewParams, { history: "replace" });
  const s = data.summary;
  const prev = data.previous;
  const group: SeriesGroup = view.group ?? autoGroup(data.range.days);

  if (data.campaigns.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        <Header data={data} />
        <div className="rounded-card border border-hairline">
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

  const nothing = s.views === 0 && s.submissions === 0;
  return (
    <div className="flex flex-col gap-6">
      <Header data={data} />

      {/* Filters: everything below follows them. One row; on phones it scrolls sideways. */}
      <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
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
          onChange={(v) => setFilters({ range: v.range === "30d" ? null : v.range, from: v.range === "custom" ? v.from : null, to: v.range === "custom" ? v.to : null, compare: v.compare === "previous" ? null : v.compare })}
        />
      </div>

      {data.compare && <p className="-mt-3 text-caption text-muted-foreground">Compared with {spanLabel(data.compare.from, data.compare.to)}</p>}

      <div className={cn("flex flex-col gap-6 transition-opacity", pending && "pointer-events-none opacity-60")} aria-busy={pending}>
        {nothing ? (
          <div className="rounded-card border border-hairline">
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
          <>
            {/* The five boxes: every one keeps the same lines so nothing jumps. */}
            <dl className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-6 [&>*]:md:col-span-2 [&>*:nth-child(n+4)]:md:col-span-3">
              <Stat
                label="Views"
                info="Times people watched your clips, counted inside each clip's 30-day earning window. Rejected clips never count."
                value={formatCompact(s.views)}
                delta={{ share: change(s.views, prev?.views), text: null }}
                hint={`${formatCompact(s.paidViews)} paid`}
              />
              <Stat
                label="Spend"
                info="What you paid creators for these views, plus our 10% fee. Money for clips waiting for your review is shown separately."
                value={formatUSD(s.spentCents)}
                delta={{ share: change(s.spentCents, prev?.spentCents), text: null, neutral: true }}
                hint={
                  s.waitingCents > 0 ? (
                    <Link href="/b/submissions" className="underline-offset-4 hover:underline">
                      +{formatUSD(s.waitingCents)} waiting{data.overdue > 0 ? ` · ${data.overdue} overdue` : ""}
                    </Link>
                  ) : (
                    "Our 10% fee included"
                  )
                }
              />
              <div className="col-span-2 grid grid-cols-2 gap-px overflow-hidden rounded-inner bg-hairline">
                <Stat
                  inset
                  label="eCPM"
                  info="What 1,000 views really cost you: everything you spent, our fee included, divided by your views. Caps and free views bring it below your rate."
                  value={usd(s.ecpmCents)}
                  delta={{ share: change(s.ecpmCents, prev?.ecpmCents), text: null, lowerIsBetter: true }}
                  hint={s.ecpmBeforeFeeCents === null ? "After your first approval" : `${usd(s.ecpmBeforeFeeCents)} before fee${filters.paid === "pending" ? " · if approved" : ""}`}
                />
                <Stat inset label="CPM" info="The rate you set per 1,000 views (when campaigns differ, the average weighted by views)." value={usd(s.cpmCents)} hint="Your rate" />
              </div>
              <Stat
                label="Submissions"
                info="Clips creators sent in this range."
                value={formatCompact(s.submissions)}
                delta={{ share: change(s.submissions, prev?.submissions), text: null, neutral: true }}
                hint={`${s.submissionsSplit.approved} approved · ${s.submissionsSplit.waiting} waiting · ${s.submissionsSplit.rejected} rejected`}
              />
              <Stat
                label="Engagement"
                info="Likes, comments and shares, out of every view TikTok counted on the same clips in this range. Most brand accounts on TikTok sit around 3.5–4.5%."
                value={pct(s.engagementRate)}
                delta={{ share: change(s.engagementRate, prev?.engagementRate), text: null }}
                hint={s.engagementRate === null ? "Shows once clips have views" : s.engagementRate > 0.045 ? "Above TikTok average" : s.engagementRate >= 0.035 ? "About TikTok average" : "Below TikTok average"}
              />
            </dl>

            <ChartCard data={data} metric={view.metric} mode={view.mode} group={group} onView={setView} />

            {data.split.length > 0 && (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <SplitCard title="Views" rows={data.split.map((r) => ({ id: r.id, label: r.title, value: r.views }))} format={formatCompact} />
                <SplitCard title="Posts" rows={data.split.map((r) => ({ id: r.id, label: r.title, value: r.posts }))} format={(n) => String(n)} />
              </div>
            )}

            {/* Four numbers a marketer quotes in a meeting. */}
            <dl className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
              <Stat
                label="Budget pace"
                info="When your budget left runs out if spending keeps the last 7 days' pace (waiting money included). It ignores the dates and filters above."
                value={data.pace?.runsOutOn ? `Runs out ${shortDate(data.pace.runsOutOn)}` : "—"}
                hint="Last 7 days"
                small
              />
              <Stat
                label="Cost per engagement"
                info="What one like, comment or share cost: spend divided by the likes, comments and shares gained in this range."
                value={s.costPerEngagementCents === null ? "—" : formatUSD(Math.max(1, Math.round(s.costPerEngagementCents)))}
                delta={{ share: change(s.costPerEngagementCents, prev?.costPerEngagementCents), text: null, lowerIsBetter: true }}
                hint={`${formatCompact(s.engagements)} likes, comments, shares`}
                small
              />
              <Stat
                label="Views per clip"
                info="Average counted views each approved clip brought in this range."
                value={s.viewsPerApprovedClip === null ? "—" : formatCompact(s.viewsPerApprovedClip)}
                delta={{ share: s.approvedClips >= 5 ? change(s.viewsPerApprovedClip, prev?.viewsPerApprovedClip) : null, text: null }}
                hint={`${s.approvedClips} approved clips`}
                small
              />
              <Stat
                label="Hit rate"
                info={`Approved clips that passed ${formatCompact(HIT_VIEWS)} views, about what a typical approved clip gets.`}
                value={pct(s.hitRate, 0)}
                delta={{ share: s.approvedClips >= 5 ? change(s.hitRate, prev?.hitRate) : null, text: null }}
                hint={`Clips past ${formatCompact(HIT_VIEWS)} views`}
                small
              />
            </dl>

            <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
              <TopCreators data={data} />
              <TopVideos data={data} sort={view.vsort} onSort={(vsort) => setView({ vsort: vsort === "views" ? null : vsort })} onOpen={(clip) => setView({ clip }, { history: "push" })} />
            </div>

            <PostsCard data={data} mode={view.mode} group={group} />

            {data.byCampaign && <ByCampaign rows={data.byCampaign} />}

            <ClipResults data={data} />
          </>
        )}
      </div>

      <ClipDetailPanel clipId={view.clip} onClose={() => setView({ clip: null })} />
    </div>
  );
}

function Header({ data }: { data: AnalyticsPageData }) {
  const hours = data.lastReadAt ? Math.max(0, Math.round((Date.parse(data.now) - Date.parse(data.lastReadAt)) / 3_600_000)) : null;
  return (
    <div className="flex flex-col gap-1.5 pt-2">
      <h1 className="flex items-center gap-2 text-page font-bold tracking-[-0.025em]">
        Analytics
        <InfoTip label="How we count">
          Every number comes from TikTok (views, likes, comments, shares, read a few times a day) or from Clippifi (approvals, spend, our 10% fee). Views count inside each clip&apos;s 30-day earning window; rejected clips never count; fraud-removed views come off. Spend lands on the day the views happened, so past days can grow as you approve clips.
        </InfoTip>
      </h1>
      <div className="flex flex-wrap items-center gap-2">
        {hours !== null && <span className="text-small text-muted-foreground">Updated {hours === 0 ? "just now" : `${hours}h ago`}</span>}
        <SampleNotice />
      </div>
    </div>
  );
}

const shortDate = (day: string) => dayMonth(day);

type Delta = { share: number | null; text: string | null; neutral?: boolean; lowerIsBetter?: boolean };

/** One box: label (with ⓘ), value, change line, one hint line. Both lower lines always keep their space. */
function Stat({ label, info, value, delta, hint, inset, small }: { label: string; info: string; value: string; delta?: Delta; hint?: React.ReactNode; inset?: boolean; small?: boolean }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1 bg-muted p-4", !inset && "rounded-inner")}>
      <dt className="flex min-w-0 items-center gap-1 text-small text-muted-foreground">
        <span className="truncate">{label}</span>
        <InfoTip label={label}>{info}</InfoTip>
      </dt>
      <dd className={cn("font-semibold tracking-[-0.02em] whitespace-nowrap tabular-nums", small ? "text-subhead" : "text-stat")}>{value}</dd>
      <dd className="min-h-5 text-caption">{delta && <DeltaLine {...delta} />}</dd>
      <dd className="min-h-5 truncate text-caption text-muted-foreground">{hint}</dd>
    </div>
  );
}

function DeltaLine({ share, text, neutral, lowerIsBetter }: Delta) {
  if (share === null || !Number.isFinite(share) || Math.abs(share) < 0.0005) return null;
  const up = share >= 0;
  const good = neutral ? null : lowerIsBetter ? !up : up;
  const Icon = up ? TrendUp : TrendDown;
  return (
    <span className={cn("inline-flex items-center gap-1 font-medium", good === true && "text-success", good === false && "text-destructive", good === null && "text-foreground")}>
      <Icon className="size-3.5" />
      {Math.abs(share * 100).toFixed(Math.abs(share) < 0.1 ? 1 : 0)}%
      {text && <span className="font-normal text-muted-foreground">{text}</span>}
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
          <ChevronDown className="size-3.5 text-muted-foreground" />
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
                  {c.status === "ended" && <span className="text-caption text-muted-foreground">Ended</span>}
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
    <div className="flex shrink-0 gap-1 rounded-full bg-field p-1" role="group" aria-label="Platforms">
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
            className={cn("rounded-full px-3 py-1 text-small font-medium capitalize transition-colors", active ? "bg-background shadow-xs" : "text-muted-foreground")}
          >
            {p === "tiktok" ? "TikTok" : p === "youtube" ? "YouTube" : "Instagram"}
          </button>
        );
      })}
    </div>
  );
}

function ChartCard({ data, metric, mode, group, onView }: { data: AnalyticsPageData; metric: ChartMetric; mode: "daily" | "cumulative"; group: SeriesGroup; onView: ReturnType<typeof useQueryStates<typeof viewParams>>[1] }) {
  const key = (m: ChartMetric) => (m === "spend" ? "spentCents" : m) as "views" | "likes" | "comments" | "shares" | "spentCents";
  const points = useMemo(() => {
    const pick = (series: typeof data.series) => (mode === "cumulative" ? cumulative(series) : groupSeries(series, group));
    const main = pick(data.series);
    // The comparison line is drawn day for day; weeks and months don't line up, so only on days.
    const before = data.compareSeries && (mode === "cumulative" || group === "day") ? pick(data.compareSeries) : null;
    return main.map((p, i) => ({ day: p.day, value: p[key(metric)], before: before?.[i]?.[key(metric)] }));
  }, [data, metric, mode, group]);
  const total = metric === "spend" ? formatUSD(data.summary.spentCents) : formatCompact(data.summary[metric === "views" ? "views" : metric]);
  return (
    <section aria-label="Over time" className="flex flex-col gap-4 rounded-card border border-hairline p-4 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="flex items-baseline gap-2">
          <span className="text-stat font-semibold tracking-[-0.02em] tabular-nums">{total}</span>
          <span className="text-small text-muted-foreground">{METRIC_LABEL[metric].toLowerCase()}</span>
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Tabs value={metric} onValueChange={(m) => onView({ metric: m === "views" ? null : (m as ChartMetric) })}>
            <TabsList variant="segmented" aria-label="What the chart shows">
              {(Object.keys(METRIC_LABEL) as ChartMetric[]).map((m) => (
                <TabsTrigger key={m} value={m}>
                  {METRIC_LABEL[m]}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <Tabs value={mode} onValueChange={(m) => onView({ mode: m === "daily" ? null : (m as "cumulative") })}>
            <TabsList variant="segmented" aria-label="Daily or running total">
              <TabsTrigger value="daily">Daily</TabsTrigger>
              <TabsTrigger value="cumulative">Cumulative</TabsTrigger>
            </TabsList>
          </Tabs>
          {mode === "daily" && data.range.days > 14 && (
            <Select value={group} onValueChange={(g) => onView({ group: g as SeriesGroup })}>
              <SelectTrigger size="sm" aria-label="Group by" className="w-auto">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="day">By day</SelectItem>
                <SelectItem value="week">By week</SelectItem>
                <SelectItem value="month">By month</SelectItem>
              </SelectContent>
            </Select>
          )}
        </div>
      </div>
      <AnalyticsChart data={points} label={METRIC_LABEL[metric]} money={metric === "spend"} compare={points.some((p) => p.before !== undefined)} />
      {data.compareNote && <p className="text-caption text-muted-foreground">{data.compareNote}</p>}
    </section>
  );
}

function SplitCard({ title, rows, format }: { title: string; rows: { id: string; label: string; value: number }[]; format: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <section aria-label={`${title} by campaign`} className="flex flex-col gap-3 rounded-card border border-hairline p-4 sm:p-5">
      <h2 className="text-small font-semibold">{title} by campaign</h2>
      <ul className="flex flex-col gap-2.5">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-3 text-small">
              <span className="truncate">{r.label}</span>
              <span className="shrink-0 font-medium tabular-nums">{format(r.value)}</span>
            </div>
            <span className="h-1.5 overflow-hidden rounded-full bg-muted">
              <span className="block h-full rounded-full bg-foreground/70" style={{ width: `${(r.value / max) * 100}%` }} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Cover({ hue }: { hue: number }) {
  return <span aria-hidden className="h-11 w-8 shrink-0 rounded-thumb" style={{ backgroundImage: `linear-gradient(160deg, hsl(${hue} 55% 30%), hsl(${hue + 30} 65% 55%))` }} />;
}

function TopCreators({ data }: { data: AnalyticsPageData }) {
  const [all, setAll] = useState(false);
  const rows = all ? data.creators : data.creators.slice(0, TOP);
  const single = data.campaigns.find((c) => c.id === data.filters.campaign);
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);
  return (
    <section aria-label="Top creators" className="flex flex-col rounded-card border border-hairline">
      <header className="flex min-h-14 items-center justify-between gap-3 px-4 sm:px-5">
        <h2 className="text-small font-semibold">
          Top creators <span className="font-normal text-muted-foreground">{data.creators.length}</span>
        </h2>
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
      <div className="overflow-x-auto">
        <table className="w-full min-w-[34rem] text-small">
          <thead className="text-caption text-muted-foreground">
            <tr className="border-y border-hairline">
              <th className="px-4 py-2 text-left font-medium sm:px-5">Creator</th>
              <th className="px-2 py-2 text-right font-medium">Clips</th>
              <th className="px-2 py-2 text-right font-medium">Views</th>
              <th className="px-2 py-2 text-right font-medium">eCPM</th>
              <th className="px-4 py-2 text-right font-medium sm:px-5">Engagement</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {rows.map((c) => (
              <tr key={c.handle}>
                <td className="px-4 py-2.5 sm:px-5">
                  <span className="flex flex-col">
                    <span className="font-medium">{c.name}</span>
                    <span className="text-caption text-muted-foreground">@{c.handle}</span>
                  </span>
                </td>
                <td className="px-2 py-2.5 text-right tabular-nums">{c.clips}</td>
                <td className="px-2 py-2.5 text-right font-medium tabular-nums">{formatCompact(c.views)}</td>
                <td className="px-2 py-2.5 text-right tabular-nums">{usd(c.ecpmCents)}</td>
                <td className="px-4 py-2.5 text-right tabular-nums sm:px-5">{pct(c.engagementRate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data.creators.length > TOP && (
        <button type="button" onClick={() => setAll(!all)} className="border-t border-hairline px-4 py-3 text-left text-small font-medium text-muted-foreground hover:text-foreground sm:px-5">
          {all ? "Show top 10" : `Show all ${data.creators.length}`}
        </button>
      )}
    </section>
  );
}

function TopVideos({ data, sort, onSort, onOpen }: { data: AnalyticsPageData; sort: VideoSort; onSort: (s: VideoSort) => void; onOpen: (id: string) => void }) {
  const [all, setAll] = useState(false);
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
  const rows = all ? sorted : sorted.slice(0, TOP);
  return (
    <section aria-label="Top videos" className="flex flex-col rounded-card border border-hairline">
      <header className="flex min-h-14 items-center justify-between gap-3 px-4 sm:px-5">
        <h2 className="text-small font-semibold">Top videos</h2>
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
      <ul className="divide-y divide-hairline border-t border-hairline">
        {rows.map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => onOpen(c.id)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-muted/60 sm:px-5">
              <Cover hue={c.coverHue} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-small font-medium">{c.title}</span>
                <span className="flex items-center gap-1.5 truncate text-caption text-muted-foreground">
                  {c.creatorName}
                  {c.removed && <span className="rounded-full bg-muted px-1.5 py-0.5 text-fine font-medium">Post removed</span>}
                  {c.outcome === "waiting" && <span className="rounded-full bg-muted px-1.5 py-0.5 text-fine font-medium">Waiting</span>}
                </span>
              </span>
              <span className="flex shrink-0 flex-col items-end">
                <span className="text-small font-semibold tabular-nums">{formatCompact(c.views)}</span>
                <span className="text-caption text-muted-foreground tabular-nums">
                  {sort === "cheapest" ? `${usd(c.ecpmCents)} eCPM` : c.totalViews >= ENGAGEMENT_FLOOR ? `${pct(c.engagementRate)} eng.` : "—"}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {data.videos.length > TOP && (
        <button type="button" onClick={() => setAll(!all)} className="border-t border-hairline px-4 py-3 text-left text-small font-medium text-muted-foreground hover:text-foreground sm:px-5">
          {all ? "Show top 10" : `Show all ${data.videos.length}`}
        </button>
      )}
    </section>
  );
}

function PostsCard({ data, mode, group }: { data: AnalyticsPageData; mode: "daily" | "cumulative"; group: SeriesGroup }) {
  const points = useMemo(() => (mode === "cumulative" ? cumulative(data.series) : groupSeries(data.series, group)).map((p) => ({ day: p.day, value: p.posts })), [data.series, mode, group]);
  const total = data.series.reduce((t, p) => t + p.posts, 0);
  return (
    <section aria-label="Posts" className="flex flex-col gap-4 rounded-card border border-hairline p-4 sm:p-5">
      <p className="flex items-baseline gap-2">
        <span className="text-stat font-semibold tracking-[-0.02em] tabular-nums">{total}</span>
        <span className="text-small text-muted-foreground">posts {mode === "cumulative" ? "in total" : group === "day" ? "per day" : `per ${group}`}</span>
      </p>
      <AnalyticsChart data={points} label="Posts" kind={mode === "cumulative" ? "area" : "bar"} className="h-40 sm:h-48" />
    </section>
  );
}

function ByCampaign({ rows }: { rows: NonNullable<AnalyticsPageData["byCampaign"]> }) {
  return (
    <section aria-label="By campaign" className="flex flex-col rounded-card border border-hairline">
      <h2 className="flex min-h-14 items-center px-4 text-small font-semibold sm:px-5">By campaign</h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[44rem] text-small">
          <thead className="text-caption text-muted-foreground">
            <tr className="border-y border-hairline">
              <th className="px-4 py-2 text-left font-medium sm:px-5">Campaign</th>
              <th className="px-2 py-2 text-right font-medium">Views</th>
              <th className="px-2 py-2 text-right font-medium">Spend</th>
              <th className="px-2 py-2 text-right font-medium">eCPM</th>
              <th className="px-2 py-2 text-right font-medium">Engagement</th>
              <th className="px-2 py-2 text-right font-medium">Clips</th>
              <th className="w-40 px-4 py-2 text-left font-medium sm:px-5">Budget used</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-2.5 sm:px-5">
                  <Link href={`/b/campaigns/${r.id}`} className="font-medium underline-offset-4 hover:underline">
                    {r.title}
                  </Link>
                  {r.status === "ended" && <span className="ms-2 text-caption text-muted-foreground">Ended</span>}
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
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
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

function ClipResults({ data }: { data: AnalyticsPageData }) {
  const s = data.summary.submissionsSplit;
  return (
    <section aria-label="Clip results" className="flex flex-col gap-3 rounded-card border border-hairline p-4 sm:p-5">
      <h2 className="text-small font-semibold">Clip results</h2>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-small sm:grid-cols-5">
        {[
          ["Sent", s.total],
          ["Approved", s.approved],
          ["Waiting", s.waiting],
          ["Rejected", s.rejected],
        ].map(([k, v]) => (
          <div key={k} className="flex flex-col">
            <dt className="text-caption text-muted-foreground">{k}</dt>
            <dd className="font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
        <div className="flex flex-col">
          <dt className="text-caption text-muted-foreground">Approval rate · time to decide</dt>
          <dd className="font-semibold tabular-nums">
            {pct(data.results.approvalRate, 0)} · {data.results.avgDecideHours === null ? "—" : `${data.results.avgDecideHours}h`}
          </dd>
        </div>
      </dl>
    </section>
  );
}

