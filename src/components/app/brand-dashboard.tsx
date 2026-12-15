"use client";

import { FILTER_GAP } from "@/components/app/page-header";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import Link from "next/link";
import { HeaderAction } from "@/components/app/header-action";
import { InfoLabel } from "@/components/app/info-tip";
import { LoadingAvatar, LoadingButton, LoadingImage, LoadingText } from "@/components/app/loadable";
import { SampleNotice } from "@/components/app/sample-notice";
import { COMPACT, DOLLARS, StatTile, StatTiles } from "@/components/app/stat-tile";
import { Analytics, Eye, Lightning, Play, Plus, TrendDown, TrendUp, Users, Video, Wallet, Warning } from "@/components/icons";
import { AreaChart } from "@/components/goodui/area-chart";
import { dayMonth } from "@/components/app/date-range-picker";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQueryHref } from "@/hooks/use-query-href";
import { changeShare } from "@/lib/brand-math";
import { formatCompact, formatUSD } from "@/lib/format";
import type { BrandPerformance as Perf, LiveBudgets, PerformanceRange, PreviousPerformance } from "@/lib/sample-brand";
import { cn } from "@/lib/utils";

const RANGES: { value: PerformanceRange; short: string; label: string }[] = [
  { value: "7d", short: "7D", label: "Last 7 days" },
  { value: "30d", short: "30D", label: "Last 30 days" },
  { value: "all", short: "All time", label: "All time" },
];

/** What needs the brand now: each count links to the place that handles it. */
export type Attention = {
  toReview: number;
  overdue: number;
  lowBudgets: number;
  lowBudgetHref: string;
  paymentsDue: number;
};

const AVATAR_TONES = ["bg-viz-blue", "bg-viz-pink", "bg-viz-violet", "bg-viz-orange", "bg-success"];
const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

/**
 * Brand Home: five cards, one job each (user, 2026-12-15). Performance summary (the four numbers,
 * views and spend with a small trend line since Home has no big chart), the campaign that got more
 * than it paid for, what needs attention (each count links to where it's handled), this week's
 * pace, and the top clippers. Definitions sit behind dotted-underlined labels; nothing is written
 * under a number. Charts and breakdowns live in Analytics.
 */
export function BrandDashboard({
  greeting,
  ranges,
  previous,
  attention,
  budgets,
}: {
  greeting: string;
  ranges: Record<PerformanceRange, Perf>;
  previous: Record<PerformanceRange, PreviousPerformance>;
  attention: Attention;
  budgets: LiveBudgets;
}) {
  const [range, setRange] = useQueryState("range", parseAsStringLiteral(["7d", "30d", "all"] as const).withDefault("30d"));
  const r = RANGES.find((x) => x.value === range)!;
  const p = ranges[range];

  return (
    <div className={cn("flex flex-col", FILTER_GAP)}>
      <header className="flex flex-wrap items-end justify-between gap-3 pt-2">
        <div className="flex min-w-0 flex-col gap-1.5">
          <LoadingText as="h1" className="text-page font-semibold">{greeting}</LoadingText>
          <SampleNotice />
        </div>
        <LoadingButton>
          <Tabs value={range} onValueChange={(v) => setRange(v === "30d" ? null : (v as PerformanceRange))}>
            <TabsList variant="segmented" aria-label="Range">
              {RANGES.map((x) => (
                <TabsTrigger key={x.value} value={x.value}>
                  {x.short}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </LoadingButton>
        {/* Launching a campaign is a core money action: brand yellow, in the top bar. */}
        <HeaderAction>
          <Button variant="brand" asChild>
            <Link href="/b/campaigns/new">
              <Plus />
              New campaign
            </Link>
          </Button>
        </HeaderAction>
      </header>

      {/* Row 1: how it's going (the one big number, its chart, the money numbers) beside what needs you. */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <HomeCard
          icon={<Analytics />}
          title="Performance"
          // The full picture, for the same days (Home's 7D / 30D / All are Analytics presets too).
          aside={
            <LoadingText className="text-caption">
              <Link href={range === "30d" ? "/b/analytics" : `/b/analytics?range=${range}`} className="font-medium text-foreground underline-offset-4 hover:underline">
                See analytics
              </Link>
            </LoadingText>
          }
          flush
          className="xl:col-span-2"
        >
          <Performance p={p} before={previous[range]} />
        </HomeCard>
        <HomeCard icon={<Warning />} title="Needs attention" flush>
          <NeedsList a={attention} />
        </HomeCard>
      </div>

      {/* Row 2: the clips themselves (a clipping platform shows its clips), beside the money left. */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <HomeCard icon={<Video />} title="Top clips" aside={r.label} className="xl:col-span-2">
          <TopClips clips={p.topClips} />
        </HomeCard>
        {budgets.budgetCents > 0 && (
          <HomeCard icon={<Wallet />} title="Budget">
            <Budget b={budgets} />
          </HomeCard>
        )}
      </div>

      {/* Row 3: who brings the views, and what's worth knowing, in plain sentences. */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <HomeCard icon={<Users />} title="Top clippers" aside={r.label} className="xl:col-span-2">
          <TopClippers rows={p.topClippers} />
        </HomeCard>
        <HomeCard icon={<Lightning />} title="Insights">
          <Insights now={ranges["7d"].views} before={previous["7d"]?.views ?? null} over={p.overperformer} />
        </HomeCard>
      </div>
    </div>
  );
}

/** A titled card: icon and title on a header row over a hairline, then its one job. */
function HomeCard({ icon, title, aside, flush, className, children }: { icon: React.ReactNode; title: string; aside?: React.ReactNode; flush?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className={cn("flex min-w-0 flex-col overflow-hidden rounded-card bg-surface", className)}>
      <header className="flex items-center justify-between gap-3 border-b border-separator px-4 py-3">
        <LoadingText as="h2" className="flex items-center gap-2 text-small font-medium [&_svg]:size-4 [&_svg]:text-muted">
          {icon}
          {title}
        </LoadingText>
        {typeof aside === "string" ? <LoadingText className="text-caption text-muted">{aside}</LoadingText> : aside}
      </header>
      <div className={cn("flex flex-1 flex-col", !flush && "p-4")}>{children}</div>
    </section>
  );
}

function CardEmpty({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-1.5 py-8 text-center [&_svg]:mb-1 [&_svg]:size-6 [&_svg]:text-muted">
      {icon}
      <p className="text-small font-medium">{title}</p>
      <p className="max-w-64 text-caption text-muted">{text}</p>
    </div>
  );
}

/** The one big number (views, with its change) over a chart you can scrub, then the money numbers. */
function Performance({ p, before }: { p: Perf; before: PreviousPerformance }) {
  const share = before ? changeShare(p.views, before.views) : null;
  const up = share !== null && share >= 0;
  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-1 px-4 pt-4">
        <LoadingText className="text-small text-muted">
          <InfoLabel label="Views">Verified views in this range on clips you approved. Clips still waiting for your review don&apos;t count yet.</InfoLabel>
        </LoadingText>
        <div className="flex h-11 items-center gap-3">
          <LoadingText className="text-hero leading-none font-semibold tabular-nums">{formatCompact(p.views)}</LoadingText>
          {share !== null && Math.abs(share) >= 0.0005 && (
            <LoadingText className={cn("inline-flex items-center gap-1 text-small font-medium", up ? "text-success-soft-foreground" : "text-danger")}>
              {up ? <TrendUp className="size-3.5" /> : <TrendDown className="size-3.5" />}
              {Math.round(Math.abs(share) * 100)}%
            </LoadingText>
          )}
        </div>
      </div>
      <div className="px-2 pt-1 pb-2">
        <LoadingImage className="rounded-md">
          <AreaChart
            data={p.series.map((d) => ({ label: dayMonth(d.day), value: d.views }))}
            headline="none"
            showChange={false}
            color="var(--viz-blue)"
            height={140}
            axis={false}
            grid={false}
            grain={false}
            formatValue={(n) => formatCompact(n)}
          />
        </LoadingImage>
      </div>
      <StatTiles columns={3} className="grid-cols-3 [&>*:last-child:nth-child(odd)]:col-span-1">
        <StatTile
          label="Spend"
          info="What approved clips earned creators in this range, plus our 10% fee. It includes money owed for clips that are still earning."
          value={p.spentCents / 100}
          format={DOLLARS}
        />
        <StatTile
          label="eCPM"
          info="What 1,000 views really cost you, our fee included. Your rate plus our fee is the most it can be; free views bring it down."
          value={p.costPer1kCents === null ? null : p.costPer1kCents / 100}
          format={DOLLARS}
        />
        <StatTile
          label="Free views"
          info="Views you got without paying for them: before a clip reached your minimum, and after it hit your cap per clip."
          value={p.freeViews}
          format={COMPACT}
        />
      </StatTiles>
    </div>
  );
}

/** What needs the brand, as a quiet list: the label (defined on hover) and its count, which links to where it's cleared. */
function NeedsList({ a }: { a: Attention }) {
  const withQuery = useQueryHref();
  const rows = [
    { label: "Clips to review", n: a.toReview, href: "/b/submissions", info: "Clips creators sent that you haven't approved or rejected yet. Nothing is approved automatically." },
    { label: "Overdue", n: a.overdue, href: "/b/submissions", info: "Clips waiting more than 72 hours since they started earning. After 7 days Clippifi steps in." },
    { label: "Budgets low", n: a.lowBudgets, href: withQuery(a.lowBudgetHref), info: "Live campaigns with less than 20% of their budget left." },
    { label: "Payments due", n: a.paymentsDue, href: "/b/billing", info: "Campaigns waiting for your bank transfer before they go live." },
  ];
  return (
    <ul className="flex flex-1 flex-col divide-y divide-separator">
      {rows.map((c) => (
        <li key={c.label} className="flex flex-1 items-center justify-between gap-3 px-4 py-3.5">
          <LoadingText className="text-small text-muted">
            <InfoLabel label={c.label}>{c.info}</InfoLabel>
          </LoadingText>
          {c.n > 0 ? (
            <Link href={c.href} className="text-section leading-none font-semibold tabular-nums underline-offset-4 hover:underline">
              <LoadingText>{c.n}</LoadingText>
            </Link>
          ) : (
            <LoadingText className="text-section leading-none font-semibold text-muted/60 tabular-nums">0</LoadingText>
          )}
        </li>
      ))}
    </ul>
  );
}

/** The best clips as what they are: vertical covers with their views. Each opens its details in Analytics. */
function TopClips({ clips }: { clips: Perf["topClips"] }) {
  if (clips.length === 0) return <CardEmpty icon={<Video />} title="No clips in this range" text="Approved clips with views show here." />;
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {clips.map((c) => (
        <li key={c.id} className="min-w-0">
          <Link href={`/b/analytics?clip=${c.id}`} className="group flex flex-col gap-2 outline-none">
            <LoadingImage className="rounded-xl">
              <span
                className="relative flex aspect-[9/16] w-full items-center justify-center overflow-hidden rounded-xl text-white transition-transform duration-200 group-hover:-translate-y-0.5"
                style={{ backgroundImage: `linear-gradient(160deg, hsl(${c.coverHue} 55% 45%), hsl(${c.coverHue + 40} 60% 20%))` }}
              >
                <Play className="size-6 opacity-90" />
                <span className="absolute inset-x-0 bottom-0 flex items-center gap-1 bg-linear-to-t from-black/60 to-transparent px-2.5 pt-6 pb-2 text-small font-semibold tabular-nums">
                  <Eye className="size-3.5" />
                  {formatCompact(c.views)}
                </span>
              </span>
            </LoadingImage>
            <LoadingText className="truncate text-small font-medium">{c.title}</LoadingText>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Money left across live campaigns and how long it lasts; adding budget is a money action (yellow). */
function Budget({ b }: { b: LiveBudgets }) {
  const withQuery = useQueryHref();
  const used = b.budgetCents > 0 ? (b.budgetCents - b.leftCents) / b.budgetCents : 0;
  return (
    <div className="flex flex-1 flex-col justify-between gap-5">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <LoadingText className="text-small text-muted">
            <InfoLabel label="Left to spend">Across your live campaigns, our 10% fee included, after money held for clips waiting for review.</InfoLabel>
          </LoadingText>
          <LoadingText className="text-page leading-none font-semibold tabular-nums">{formatUSD(b.leftCents)}</LoadingText>
        </div>
        <LoadingImage className="rounded-full">
          <div className="h-2 overflow-hidden rounded-full bg-default" role="img" aria-label={`${Math.round(used * 100)}% used`}>
            <div className="h-full rounded-full bg-viz-money" style={{ width: `${Math.max(2, used * 100)}%` }} />
          </div>
        </LoadingImage>
        <div className="flex flex-col gap-1">
          <LoadingText className="text-small text-muted">
            <InfoLabel label="Lasts">How long what&apos;s left lasts if spending keeps this week&apos;s pace.</InfoLabel>
          </LoadingText>
          <LoadingText className="text-section leading-none font-semibold">{b.runwayDays === null ? "—" : `About ${b.runwayDays} days`}</LoadingText>
        </div>
      </div>
      <LoadingButton>
        <Button variant="brand" asChild>
          <Link href={withQuery(b.addBudgetHref)}>
            <Plus />
            Add budget
          </Link>
        </Button>
      </LoadingButton>
    </div>
  );
}

/** What's worth knowing, one plain sentence each: this week's pace, and the campaign that got free views. */
function Insights({ now, before, over }: { now: number; before: number | null; over: Perf["overperformer"] }) {
  const share = before ? changeShare(now, before) : null;
  const pct = share === null ? null : Math.round(Math.abs(share) * 100);
  const items: { icon: React.ReactNode; text: React.ReactNode }[] = [];
  if (now > 0 || before) {
    items.push({
      icon: share !== null && share < 0 ? <TrendDown /> : <TrendUp />,
      text: share === null || pct === 0 ? "Views are steady this week." : share > 0 ? `Views are up ${pct}% on last week.` : `Views are down ${pct}% on last week.`,
    });
  }
  if (over) {
    items.push({
      icon: <Lightning />,
      text: (
        <>
          <Link href={`/b/campaigns/${over.id}`} className="font-medium underline-offset-4 hover:underline">
            {over.title}
          </Link>{" "}
          got {formatCompact(over.freeViews)} views it didn&apos;t pay for.
        </>
      ),
    });
  }
  if (items.length === 0) return <CardEmpty icon={<Lightning />} title="Nothing to point out yet" text="Insights show here once clips get views." />;
  return (
    <ul className="flex flex-col gap-4">
      {items.map((it, i) => (
        <li key={i} className="flex gap-3">
          <LoadingAvatar className="size-8">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-default text-muted [&_svg]:size-4">{it.icon}</span>
          </LoadingAvatar>
          <LoadingText as="p" className="pt-1 text-small text-pretty">
            {it.text}
          </LoadingText>
        </li>
      ))}
    </ul>
  );
}

/** Creators ranked by views in the range: initials, name, a bar against the leader, views. */
function TopClippers({ rows }: { rows: Perf["topClippers"] }) {
  if (rows.length === 0) return <CardEmpty icon={<Users />} title="No clipper views in this range" text="Creators with views in this range rank here." />;
  const top = Math.max(1, ...rows.map((c) => c.views));
  return (
    <ol className="flex flex-col gap-3">
      {rows.map((c, i) => (
        <li key={c.name} className="flex items-center gap-3">
          <LoadingAvatar className="size-8">
            <span aria-hidden className={cn("flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white", AVATAR_TONES[i % AVATAR_TONES.length])}>
              {initials(c.name)}
            </span>
          </LoadingAvatar>
          <span className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span className="flex items-baseline justify-between gap-3">
              <LoadingText className="truncate text-small font-medium">{c.name}</LoadingText>
              <LoadingText className="flex shrink-0 items-center gap-1 text-small font-semibold tabular-nums">
                <Eye className="size-3.5 text-muted" />
                {formatCompact(c.views)}
              </LoadingText>
            </span>
            <LoadingImage className="rounded-full">
              <span className="block h-1.5 overflow-hidden rounded-full bg-default">
                <span className={cn("block h-full rounded-full", AVATAR_TONES[i % AVATAR_TONES.length])} style={{ width: `${Math.max(2, (c.views / top) * 100)}%` }} />
              </span>
            </LoadingImage>
          </span>
        </li>
      ))}
    </ol>
  );
}
