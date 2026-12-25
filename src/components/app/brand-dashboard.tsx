"use client";

import { FILTER_GAP } from "@/components/app/page-header";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import Link from "next/link";
import { HeaderAction } from "@/components/app/header-action";
import { InfoLabel } from "@/components/app/info-tip";
import { LoadingAvatar, LoadingButton, LoadingImage, LoadingText } from "@/components/app/loadable";
import { COMPACT, DOLLARS, StatTile, StatTiles } from "@/components/app/stat-tile";
import { HomeCard, NeedsAttention } from "@/components/app/needs-attention";
import { UserAvatar } from "@/components/app/user-avatar";
import { Analytics, ChevronRight, Eye, Lightning, Plus, TrendDown, TrendUp, Users, Video, Wallet } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQueryHref } from "@/hooks/use-query-href";
import { changeShare } from "@/lib/brand-math";
import { formatCompact, formatUSD, formatUSDCompact } from "@/lib/format";
import type { BrandPerformance as Perf, LiveBudgets, PerformanceRange, PreviousPerformance } from "@/lib/sample-brand";
import { cn } from "@/lib/utils";
import { clipCoverStyle } from "@/lib/clip-cover";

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
 * strip (four numbers with their change; every chart lives in Analytics),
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
          <Link href={`/b/analytics${rangeQuery ? `?${rangeQuery}` : ""}`} className="flex items-center gap-0.5 text-caption font-medium text-muted hover:text-foreground transition-colors">
            <LoadingText>See analytics</LoadingText>
            <ChevronRight className="size-3.5" />
          </Link>
        }
        flush
      >
        <Performance p={p} before={previous[range]} />
      </HomeCard>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <BrandNeeds a={attention} />
        <HomeCard icon={<Wallet />} title="Budget">
          {budgets.budgetCents > 0 ? (
            <Budget b={budgets} />
          ) : (
            <CardEmpty icon={<Wallet />} title="No live budget" />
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
/** An empty card or list: a muted icon, a short title and one sentence. */
function CardEmpty({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-1.5 py-6 text-center [&_svg]:mb-1 [&_svg]:size-6 [&_svg]:text-muted">
      {icon}
      <p className="text-small font-medium">{title}</p>
    </div>
  );
}

/**
 * The four numbers, each with its change against the period before. No trend lines here: Home says
 * what needs the brand, and the charts live in Analytics (user, 2026-12-18).
 */
function Performance({ p, before }: { p: Perf; before: PreviousPerformance }) {
  return (
    <StatTiles className="grid-cols-2 border-t-0 lg:grid-cols-4">
      <StatTile
        label="Views"
        info="Verified views on clips you approved."
        value={p.views}
        format={COMPACT}
        delta={deltaOf(p.views, before?.views)}
        deltaInline
      />
      <StatTile
        label="Spend"
        info="What approved clips earned, plus our 10% fee."
        value={p.spentCents / 100}
        format={DOLLARS}
        delta={deltaOf(p.spentCents, before?.spentCents)}
        deltaInline
        neutral
      />
      <StatTile
        label="eCPM"
        info="What 1,000 views really cost you, our fee included."
        value={p.costPer1kCents === null ? null : p.costPer1kCents / 100}
        format={DOLLARS}
        delta={deltaOf(p.costPer1kCents, before?.costPer1kCents)}
        deltaInline
        lowerIsBetter
      />
      <StatTile
        label="Free views"
        info="Views before a clip's minimum and after its cap. You don't pay for them."
        value={p.freeViews}
        format={COMPACT}
        delta={deltaOf(p.freeViews, before?.freeViews)}
        deltaInline
      />
    </StatTiles>
  );
}

/** What needs the brand: each count links to the list that clears it. */
function BrandNeeds({ a }: { a: Attention }) {
  const withQuery = useQueryHref();
  return (
    <NeedsAttention
      needs={[
        { label: "Clips to review", n: a.toReview, href: "/b/submissions", info: "Nothing is approved automatically." },
        // Submissions lists the earliest deadline first, so overdue clips are at the top.
        { label: "Overdue", n: a.overdue, href: "/b/submissions", info: "Waiting more than 72 hours. After 7 days Clippifi steps in." },
        { label: "Budgets low", n: a.lowBudgets, href: withQuery(a.lowBudgetHref), info: "Less than 20% left." },
        { label: "Payments due", n: a.paymentsDue, href: "/b/billing", info: "These go live when your transfer lands." },
      ]}
    />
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
          <InfoLabel label="Left to spend">Live campaigns, our 10% fee included. Clips waiting for review are already taken off.</InfoLabel>
        </LoadingText>
        <div className="flex items-baseline justify-between gap-3">
          <LoadingText className="text-page leading-none font-semibold tabular-nums">{formatUSD(b.leftCents)}</LoadingText>
          <LoadingText className="text-small text-muted tabular-nums">
            <span className="font-medium text-foreground">{formatUSDCompact(b.budgetCents - b.leftCents)}</span> / {formatUSDCompact(b.budgetCents)}
          </LoadingText>
        </div>
      </div>
      <LoadingImage className="rounded-full">
        <div className="h-2 overflow-hidden rounded-full bg-default" role="img" aria-label={`${Math.round(used * 100)}% used`}>
          <div className="h-full rounded-full bg-brand" style={{ width: `${Math.max(2, used * 100)}%` }} />
        </div>
      </LoadingImage>
      <div className="flex items-center justify-between gap-3">
        <LoadingText className="text-small text-muted">
          <InfoLabel label={b.runwayDays === null ? "No spending this week" : `Lasts about ${b.runwayDays} days`}>
            At this week&apos;s pace.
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
  if (clips.length === 0) return <CardEmpty icon={<Video />} title="No clips in this range" />;
  return (
    <ul className="grid grid-cols-4 gap-2.5">
      {clips.slice(0, 4).map((c) => (
        <li key={c.id} className="min-w-0">
          <Link href={`/b/analytics/clips?clip=${c.id}${rangeQuery ? `&${rangeQuery}` : ""}`} aria-label={`${c.title}, ${formatCompact(c.views)} views`} className="group block rounded-media outline-none focus-visible:ring-2 focus-visible:ring-focus/50">
            <LoadingImage className="rounded-media">
              <span
                className="relative flex aspect-[3/4] w-full overflow-hidden rounded-media transition-transform duration-200 group-hover:-translate-y-0.5"
                style={clipCoverStyle(c.coverHue)}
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
  if (rows.length === 0) return <CardEmpty icon={<Users />} title="No clippers in this range" />;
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
    items.push({ icon: <Wallet />, text: `Free views cut your cost by ${Math.round(p.saved * 100)}%.` });
  }
  if (over) {
    items.push({
      icon: <Lightning />,
      text: (
        <>
          <Link href={`/b/campaigns/${over.id}`} className="font-medium hover:text-muted transition-colors">
            {over.title}
          </Link>{" "}
          got {formatCompact(over.freeViews)} views it didn&apos;t pay for.
        </>
      ),
    });
  }
  if (items.length === 0) return <CardEmpty icon={<Lightning />} title="No insights yet" />;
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
