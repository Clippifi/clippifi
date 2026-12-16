"use client";

import { FILTER_GAP } from "@/components/app/page-header";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import Link from "next/link";
import { HeaderAction } from "@/components/app/header-action";
import { InfoLabel } from "@/components/app/info-tip";
import { LoadingAvatar, LoadingButton, LoadingImage, LoadingText } from "@/components/app/loadable";
import { SampleNotice } from "@/components/app/sample-notice";
import { COMPACT, DOLLARS, StatTile, StatTiles } from "@/components/app/stat-tile";
import { UserAvatar } from "@/components/app/user-avatar";
import { Analytics, ChevronRight, Eye, Lightning, Plus, TrendDown, TrendUp, Users, Video, Wallet, Warning } from "@/components/icons";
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

/** What needs the brand now: each count links to the list that handles it. */
export type Attention = {
  toReview: number;
  overdue: number;
  lowBudgets: number;
  lowBudgetHref: string;
  paymentsDue: number;
};

/** A change as a percent for the tiles (12 = +12%); nothing when there's no earlier period or no change. */
const deltaOf = (now: number | null, before: number | null | undefined) => {
  if (now === null || before === null || before === undefined) return undefined;
  const share = changeShare(now, before);
  return share === null || !Number.isFinite(share) || Math.abs(share) < 0.0005 ? undefined : share * 100;
};

/**
 * Brand Home: "is my spend working, and what needs me?" (user, 2026-12-16). A compact Performance
 * strip (four numbers with their change and a small trend line; the full chart lives in Analytics),
 * then Needs attention beside the Budget, Top clips beside Top clippers, and Insights. Cards in a
 * row carry the same weight; definitions sit behind dotted-underlined labels.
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
  const rangeQuery = range === "30d" ? "" : `range=${range}`;

  return (
    <div className={cn("flex flex-col", FILTER_GAP)}>
      {/* The range sits right, directly above what it changes. */}
      <header className="flex flex-wrap items-end justify-between gap-3 pt-2">
        <div className="flex min-w-0 flex-col gap-1.5">
          <LoadingText as="h1" className="text-page font-semibold">
            {greeting}
          </LoadingText>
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

      <HomeCard
        icon={<Analytics />}
        title="Performance"
        aside={
          <Link href={`/b/analytics${rangeQuery ? `?${rangeQuery}` : ""}`} className="flex items-center gap-0.5 text-caption font-medium text-muted underline-offset-4 hover:text-foreground hover:underline">
            <LoadingText>See analytics</LoadingText>
            <ChevronRight className="size-3.5" />
          </Link>
        }
        flush
      >
        <Performance p={p} before={previous[range]} />
      </HomeCard>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <HomeCard icon={<Warning />} title="Needs attention" flush>
          <NeedsGrid a={attention} />
        </HomeCard>
        <HomeCard icon={<Wallet />} title="Budget">
          {budgets.budgetCents > 0 ? (
            <Budget b={budgets} />
          ) : (
            <CardEmpty icon={<Wallet />} title="No live budget" text="Fund a campaign and its budget shows here." />
          )}
        </HomeCard>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <HomeCard icon={<Video />} title="Top clips" aside={r.label}>
          <TopClips clips={p.topClips} rangeQuery={rangeQuery} />
        </HomeCard>
        <HomeCard icon={<Users />} title="Top clippers" aside={r.label}>
          <TopClippers rows={p.topClippers.slice(0, 4)} />
        </HomeCard>
      </div>

      <HomeCard icon={<Lightning />} title="Insights" flush>
        <Insights p={p} week={ranges["7d"].views} weekBefore={previous["7d"]?.views ?? null} />
      </HomeCard>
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

/** An empty card or list: a muted icon, a short title and one sentence. */
function CardEmpty({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-1.5 py-6 text-center [&_svg]:mb-1 [&_svg]:size-6 [&_svg]:text-muted">
      {icon}
      <p className="text-small font-medium">{title}</p>
      <p className="max-w-64 text-caption text-muted">{text}</p>
    </div>
  );
}

/**
 * The four numbers, each with its change against the period before and a small trend line in its
 * metric colour (views blue, spend money, eCPM grey). Free views has no daily series yet, so no line.
 */
function Performance({ p, before }: { p: Perf; before: PreviousPerformance }) {
  // What 1,000 views cost each day (days without views have no price, so they're skipped).
  const ecpmByDay = p.series.filter((d) => d.views > 0).map((d) => (d.spentCents / d.views) * 10);
  return (
    <StatTiles className="grid-cols-2 border-t-0 lg:grid-cols-4">
      <StatTile
        label="Views"
        info="Verified views in this range on clips you approved. Clips still waiting for your review don't count yet."
        value={p.views}
        format={COMPACT}
        delta={deltaOf(p.views, before?.views)}
        deltaInline
        trend={p.series.map((d) => d.views)}
        color="var(--viz-blue)"
      />
      <StatTile
        label="Spend"
        info="What approved clips earned creators in this range, plus our 10% fee. It includes money owed for clips that are still earning."
        value={p.spentCents / 100}
        format={DOLLARS}
        delta={deltaOf(p.spentCents, before?.spentCents)}
        deltaInline
        neutral
        trend={p.series.map((d) => d.spentCents)}
        color="var(--viz-money)"
      />
      <StatTile
        label="eCPM"
        info="What 1,000 views really cost you, our fee included. Your rate plus our fee is the most it can be; free views bring it down."
        value={p.costPer1kCents === null ? null : p.costPer1kCents / 100}
        format={DOLLARS}
        delta={deltaOf(p.costPer1kCents, before?.costPer1kCents)}
        deltaInline
        lowerIsBetter
        trend={ecpmByDay}
        color="var(--muted)"
      />
      <StatTile
        label="Free views"
        info="Views you got without paying for them: before a clip reached your minimum, and after it hit your cap per clip."
        value={p.freeViews}
        format={COMPACT}
        delta={deltaOf(p.freeViews, before?.freeViews)}
        deltaInline
      />
    </StatTiles>
  );
}

/** What needs the brand, 2 × 2: each count links to the list that clears it; zero is muted. */
function NeedsGrid({ a }: { a: Attention }) {
  const withQuery = useQueryHref();
  const cells = [
    { label: "Clips to review", n: a.toReview, href: "/b/submissions", info: "Clips creators sent that you haven't approved or rejected yet. Nothing is approved automatically." },
    // Submissions lists the earliest deadline first, so overdue clips are at the top.
    { label: "Overdue", n: a.overdue, href: "/b/submissions", info: "Clips waiting more than 72 hours since they started earning. After 7 days Clippifi steps in." },
    { label: "Budgets low", n: a.lowBudgets, href: withQuery(a.lowBudgetHref), info: "Live campaigns with less than 20% of their budget left." },
    { label: "Payments due", n: a.paymentsDue, href: "/b/billing", info: "Campaigns waiting for your bank transfer before they go live." },
  ];
  return (
    <ul className="grid flex-1 grid-cols-2 gap-px bg-separator">
      {cells.map((c) => (
        <li key={c.label} className="relative flex min-h-22 flex-col justify-between gap-2 bg-surface p-4">
          <LoadingText className="text-small text-muted">
            <InfoLabel label={c.label}>{c.info}</InfoLabel>
          </LoadingText>
          {c.n > 0 ? (
            <Link href={c.href} aria-label={`${c.label}: ${c.n}`} className="flex items-center justify-between gap-2 outline-none after:absolute after:inset-0 hover:after:bg-foreground/3 focus-visible:after:ring-2 focus-visible:after:ring-focus/50 focus-visible:after:ring-inset">
              <LoadingText className="text-page leading-none font-semibold tabular-nums">{c.n}</LoadingText>
              <ChevronRight className="size-4 text-muted" />
            </Link>
          ) : (
            <LoadingText className="text-page leading-none font-semibold text-muted/60 tabular-nums">0</LoadingText>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Money left across live campaigns, how much is used, how long it lasts, and Add budget (money: yellow). */
function Budget({ b }: { b: LiveBudgets }) {
  const withQuery = useQueryHref();
  const used = b.budgetCents > 0 ? (b.budgetCents - b.leftCents) / b.budgetCents : 0;
  return (
    <div className="flex flex-1 flex-col justify-between gap-4">
      <div className="flex flex-col gap-1">
        <LoadingText className="text-small text-muted">
          <InfoLabel label="Left to spend">Across your live campaigns, our 10% fee included, after money held for clips waiting for review.</InfoLabel>
        </LoadingText>
        <div className="flex items-baseline justify-between gap-3">
          <LoadingText className="text-page leading-none font-semibold tabular-nums">{formatUSD(b.leftCents)}</LoadingText>
          <LoadingText className="text-small text-muted tabular-nums">
            {Math.round(used * 100)}% of {formatUSD(b.budgetCents)} used
          </LoadingText>
        </div>
      </div>
      <LoadingImage className="rounded-full">
        <div className="h-2 overflow-hidden rounded-full bg-default" role="img" aria-label={`${Math.round(used * 100)}% used`}>
          <div className="h-full rounded-full bg-viz-money" style={{ width: `${Math.max(2, used * 100)}%` }} />
        </div>
      </LoadingImage>
      <div className="flex items-center justify-between gap-3">
        <LoadingText className="text-small text-muted">
          <InfoLabel label={b.runwayDays === null ? "No spending this week" : `Lasts about ${b.runwayDays} days`}>
            How long what&apos;s left lasts if spending keeps this week&apos;s pace.
          </InfoLabel>
        </LoadingText>
        <LoadingButton>
          <Button variant="brand" size="sm" asChild>
            <Link href={withQuery(b.addBudgetHref)}>
              <Plus />
              Add budget
            </Link>
          </Button>
        </LoadingButton>
      </div>
    </div>
  );
}

/** The best clips as covers (3:4) with their views on them; each opens its details in All clips. */
function TopClips({ clips, rangeQuery }: { clips: Perf["topClips"]; rangeQuery: string }) {
  if (clips.length === 0) return <CardEmpty icon={<Video />} title="No clips in this range" text="Approved clips with views show here." />;
  return (
    <ul className="grid grid-cols-4 gap-2.5">
      {clips.slice(0, 4).map((c) => (
        <li key={c.id} className="min-w-0">
          <Link href={`/b/analytics/clips?clip=${c.id}${rangeQuery ? `&${rangeQuery}` : ""}`} aria-label={`${c.title}, ${formatCompact(c.views)} views`} className="group block rounded-media outline-none focus-visible:ring-2 focus-visible:ring-focus/50">
            <LoadingImage className="rounded-media">
              <span
                className="relative flex aspect-[3/4] w-full overflow-hidden rounded-media transition-transform duration-200 group-hover:-translate-y-0.5"
                style={{ backgroundImage: `linear-gradient(160deg, hsl(${c.coverHue} 55% 45%), hsl(${c.coverHue + 40} 60% 20%))` }}
              >
                <span className="absolute inset-x-0 bottom-0 flex items-center gap-1 bg-linear-to-t from-black/60 to-transparent px-2 pt-6 pb-1.5 text-caption font-semibold text-white tabular-nums [&_svg]:size-3.5">
                  <Eye />
                  {formatCompact(c.views)}
                </span>
              </span>
            </LoadingImage>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Creators ranked by views in the range: avatar, name, views, and a bar against the leader (views: blue). */
function TopClippers({ rows }: { rows: Perf["topClippers"] }) {
  if (rows.length === 0) return <CardEmpty icon={<Users />} title="No clipper views in this range" text="Creators with views in this range rank here." />;
  const top = Math.max(1, ...rows.map((c) => c.views));
  return (
    <ol className="flex flex-col justify-between gap-3">
      {rows.map((c) => (
        <li key={c.name} className="flex items-center gap-3">
          <LoadingAvatar className="size-8">
            <UserAvatar user={{ name: c.name }} className="size-8" />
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
                <span className="block h-full rounded-full bg-viz-blue" style={{ width: `${Math.max(2, (c.views / top) * 100)}%` }} />
              </span>
            </LoadingImage>
          </span>
        </li>
      ))}
    </ol>
  );
}

/** What's worth knowing, one plain line each: this week's pace, what free views saved, the campaign that got the most free. */
function Insights({ p, week, weekBefore }: { p: Perf; week: number; weekBefore: number | null }) {
  const share = weekBefore ? changeShare(week, weekBefore) : null;
  const pct = share === null ? null : Math.round(Math.abs(share) * 100);
  const over = p.overperformer;
  const items: { icon: React.ReactNode; text: React.ReactNode }[] = [];
  if (week > 0 || weekBefore) {
    items.push({
      icon: share !== null && share < 0 ? <TrendDown /> : <TrendUp />,
      text: share === null || pct === 0 ? "Views are steady this week." : share > 0 ? `Views are up ${pct}% on last week.` : `Views are down ${pct}% on last week.`,
    });
  }
  if (p.saved) {
    items.push({ icon: <Wallet />, text: `Free views brought what 1,000 views cost you ${Math.round(p.saved * 100)}% below your rate plus fee.` });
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
    <ul className="flex flex-col divide-y divide-separator">
      {items.map((it, i) => (
        <li key={i} className="flex items-center gap-3 px-4 py-3">
          <LoadingAvatar className="size-7">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-default text-muted [&_svg]:size-3.5">{it.icon}</span>
          </LoadingAvatar>
          <LoadingText as="p" className="min-w-0 text-small text-pretty">
            {it.text}
          </LoadingText>
        </li>
      ))}
    </ul>
  );
}
