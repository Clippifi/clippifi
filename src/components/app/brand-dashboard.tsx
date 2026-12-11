"use client";

import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { HeaderAction } from "@/components/app/header-action";
import { STATUS } from "@/components/app/brand-campaign-row";
import { useQueryHref } from "@/hooks/use-query-href";
import { IconTile } from "@/components/app/icon-tile";
import { InfoTip } from "@/components/app/info-tip";
import { ResponsiveDialog } from "@/components/app/responsive-dialog";
import { SampleNotice } from "@/components/app/sample-notice";
import {
  Bank,
  Calendar,
  CheckCircle,
  ChevronDown,
  ChevronRight,
  Clapperboard,
  Eye,
  Megaphone,
  Plus,
  Timer,
  TrendDown,
  TrendUp,
  Wallet,
} from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { Skeleton } from "@/components/ui/skeleton";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  brandCostCents,
  budgetPartsWithFee,
  changeShare,
} from "@/lib/brand-math";
import { formatCompact, formatUSD } from "@/lib/format";
import type {
  BrandCampaignStatus,
  BrandPerformance as Perf,
  LiveBudgets,
  PerformanceRange,
  PreviousPerformance,
} from "@/lib/sample-brand";
import { cn } from "@/lib/utils";

// Placeholders are the exact size of what loads into them, so nothing jumps when it arrives:
// Home only uses the small trend line (h-8, lg:h-10) and the 24/28 ring.
const TrendChart = dynamic(() => import("@/components/app/trend-chart"), {
  ssr: false,
  loading: () => <Skeleton className="h-8 w-full rounded-thumb lg:h-10" />,
});
const ScoreRing = dynamic(() => import("@/components/app/score-ring"), {
  ssr: false,
  loading: () => <Skeleton className="size-24 rounded-full sm:size-28" />,
});

const RANGES: {
  value: PerformanceRange;
  label: string;
  short: string; // the range button on phones, where "Last" doesn't fit beside New campaign
  long: string;
  before: string | null;
}[] = [
  {
    value: "7d",
    label: "Last 7 days",
    short: "7 days",
    long: "the last 7 days",
    before: "the 7 days before",
  },
  {
    value: "30d",
    label: "Last 30 days",
    short: "30 days",
    long: "the last 30 days",
    before: "the 30 days before",
  },
  {
    value: "all",
    label: "All time",
    short: "All time",
    long: "all time",
    before: null,
  },
];

export type NeedItem = {
  id: string;
  icon: "review" | "bank" | "draft" | "budget";
  title: string;
  detail: string;
  href: string;
};
export type CampaignLine = {
  id: string;
  title: string;
  banner: { from: string; to: string };
  status: BrandCampaignStatus;
  detail: string;
  href: string;
};
type Waiting = {
  count: number;
  views: number;
  earnedCents: number;
  overdue: number;
  nextDueHours: number | null;
};

const NEED_ICON = {
  review: Clapperboard,
  bank: Bank,
  draft: Wallet,
  budget: Timer,
} as const;

/**
 * Brand Home, laid out on the Bionis dashboard (Watermelon UI): a calm header with one range
 * control; Campaign health (four key metric cards with small trend lines) beside the live budget
 * (ring, where every dollar is, runway); three tinted list cards. Every number appears once. No
 * analytics charts: daily charts and breakdowns live in each campaign's report. Every number carries
 * a one-line summary on the card and its full definition behind an ⓘ (opens on tap, too).
 * Bionis is desktop-only, so the phone order is ours: health cards, budget, Needs you, top clips,
 * campaigns.
 */
export function BrandDashboard({
  greeting,
  ranges,
  previous,
  waiting,
  budgets,
  needs,
  campaigns,
}: {
  greeting: string;
  ranges: Record<PerformanceRange, Perf>;
  previous: Record<PerformanceRange, PreviousPerformance>;
  waiting: Waiting;
  budgets: LiveBudgets;
  needs: NeedItem[];
  campaigns: CampaignLine[];
}) {
  const withQuery = useQueryHref();
  const [range, setRange] = useQueryState("range", parseAsStringLiteral(["7d", "30d", "all"] as const).withDefault("30d"));
  const r = RANGES.find((x) => x.value === range)!;
  const p = ranges[range];
  const before = previous[range];

  return (
    <div className="grid grid-cols-1 gap-x-4 gap-y-6 sm:gap-y-8 xl:grid-cols-3">
      {/* Header: greeting, one range control, the one money action. */}
      {/* The range picker sits in the top-right corner beside the greeting, never full width. */}
      <header className="flex items-start justify-between gap-3 pt-2 xl:col-span-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <h1 className="text-page font-semibold tracking-[-0.02em]">
            {greeting}
          </h1>
          <SampleNotice />
        </div>
        <div className="flex shrink-0 gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                <Calendar />
                <span className="sm:hidden">{r.short}</span>
                <span className="max-sm:hidden">{r.label}</span>
                <ChevronDown className="size-3.5 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-44">
              <DropdownMenuRadioGroup
                value={range}
                onValueChange={(v) => setRange(v as PerformanceRange)}
              >
                {RANGES.map((x) => (
                  <DropdownMenuRadioItem key={x.value} value={x.value}>
                    {x.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          {/* Launching a campaign is a core money action: brand yellow (DESIGN.md → Buttons). It
              lives in the top bar, always in reach. */}
          <HeaderAction>
            <Button variant="brand" asChild>
              <Link href="/b/campaigns/new">
                <Plus />
                New campaign
              </Link>
            </Button>
          </HeaderAction>
        </div>
      </header>

      {/* Campaign health: the four key numbers, with the live budget beside them (tops aligned on desktop). */}
      <section
        aria-labelledby="health"
        className="flex flex-col gap-4 xl:col-span-3"
      >
        <div className="flex items-center justify-between gap-3">
          <h2
            id="health"
            className="text-section font-semibold tracking-[-0.01em]"
          >
            Campaign health
          </h2>
          <Link
            href={`/b/analytics${range === "30d" ? "" : `?range=${range}`}`}
            className="tap-target text-small font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            See analytics
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
          <div className="flex flex-col gap-3 self-start lg:grid lg:grid-cols-2 lg:self-stretch">
            {/* How much: views and spend, each with its trend line. */}
            <div className="grid grid-cols-2 gap-3 lg:contents">
              <MetricCard
                label="Views"
                info="Verified views in this period on clips you approved. Clips still waiting for your review don't count yet."
                value={formatCompact(p.views)}
                badge={
                  <Delta
                    share={before ? changeShare(p.views, before.views) : null}
                  />
                }
                trend={{
                  unit: "views",
                  data: p.series.map((d) => ({ day: d.day, value: d.views })),
                }}
                desktopLines={
                  <>
                    <ChangeLine
                      share={before ? changeShare(p.views, before.views) : null}
                    />
                    {waiting.views > 0 && (
                      <span className="text-muted-foreground">
                        <Link
                          href="/b/submissions"
                          className="font-medium text-foreground underline underline-offset-4"
                        >
                          {formatCompact(waiting.views)}
                        </Link>{" "}
                        waiting for review
                      </span>
                    )}
                  </>
                }
                details={[
                  changeSentence(
                    before ? changeShare(p.views, before.views) : null,
                    r.before,
                  ),
                  waiting.views > 0
                    ? `+${formatCompact(waiting.views)} views waiting for review.`
                    : null,
                ]}
                action={
                  waiting.count > 0
                    ? {
                        label: `Review ${waiting.count} clip${waiting.count === 1 ? "" : "s"}`,
                        href: "/b/submissions",
                      }
                    : undefined
                }
              />
              <MetricCard
                label="Spent"
                info="What approved clips earned creators in this period, plus our 10% fee. It includes money owed for clips that are still earning, not only what's been paid out."
                value={formatUSD(p.spentCents)}
                badge={
                  <Delta
                    share={
                      before
                        ? changeShare(p.spentCents, before.spentCents)
                        : null
                    }
                    neutral
                  />
                }
                trend={{
                  unit: "cents",
                  data: p.series.map((d) => ({
                    day: d.day,
                    value: d.spentCents,
                  })),
                }}
                desktopLines={
                  <>
                    {before ? (
                      <ChangeLine
                        share={changeShare(p.spentCents, before.spentCents)}
                        neutral
                      />
                    ) : (
                      <span className="text-muted-foreground">
                        Our 10% fee included
                      </span>
                    )}
                    {waiting.earnedCents > 0 && (
                      <span className="text-muted-foreground">
                        <span className="font-medium text-foreground">
                          +{formatUSD(brandCostCents(waiting.earnedCents))}
                        </span>{" "}
                        if you approve waiting clips
                      </span>
                    )}
                  </>
                }
                details={[
                  changeSentence(
                    before
                      ? changeShare(p.spentCents, before.spentCents)
                      : null,
                    r.before,
                  ),
                  waiting.earnedCents > 0
                    ? `Approving the clips waiting for review would add ${formatUSD(brandCostCents(waiting.earnedCents))}.`
                    : null,
                  "Our 10% fee is included.",
                ]}
              />
            </div>
            {/* How good: what each 1,000 views really cost, and the views that came free. */}
            <div className="grid grid-cols-2 gap-3 lg:contents">
              <MetricCard
                label="Per 1,000 views"
                info="What you actually paid for every 1,000 views, our fee included. Your rate plus our fee is the most it can be; free views bring it down."
                value={
                  p.costPer1kCents === null ? "—" : formatUSD(p.costPer1kCents)
                }
                badge={
                  p.saved ? (
                    <Badge variant="success" className="gap-0.5">
                      <TrendDown className="size-3" />
                      {Math.round(p.saved * 100)}% saved
                    </Badge>
                  ) : null
                }
                desktopLines={
                  p.listPer1kCents === null ? (
                    <span className="text-muted-foreground">
                      Shows once clips have views
                    </span>
                  ) : (
                    <>
                      <span className="text-muted-foreground">
                        Rate + fee{" "}
                        <span className="font-medium text-foreground">
                          {formatUSD(p.listPer1kCents)}
                        </span>
                      </span>
                      {p.saved ? (
                        <span className="inline-flex items-center gap-1">
                          <TrendDown className="size-3.5 text-success" />
                          <span className="font-medium">
                            {Math.round(p.saved * 100)}% saved
                          </span>
                        </span>
                      ) : null}
                    </>
                  )
                }
                details={[
                  p.listPer1kCents === null
                    ? "Shows once clips have views."
                    : `Your rate plus our fee: ${formatUSD(p.listPer1kCents)} per 1,000 views.`,
                  p.saved
                    ? `Free views brought your real cost ${Math.round(p.saved * 100)}% lower.`
                    : null,
                ]}
              />
              <MetricCard
                label="Free views"
                info="Views you got without paying: views a clip had before it reached your minimum, and views after it hit your cap per clip."
                value={formatCompact(p.freeViews)}
                badge={
                  p.views > 0 ? (
                    <Badge variant="secondary">
                      {Math.round((p.freeViews / p.views) * 100)}% of views
                    </Badge>
                  ) : null
                }
                desktopLines={
                  <span className="text-muted-foreground">
                    Before a clip&apos;s minimum and after its cap
                  </span>
                }
                details={[
                  p.views > 0
                    ? `${formatCompact(p.freeViews)} of your ${formatCompact(p.views)} views were free.`
                    : null,
                ]}
              />
            </div>
          </div>
          <BudgetNow budgets={budgets} />
        </div>
      </section>

      {/* Needs you: straight after the summary on phones; first of the three list cards on wide screens. */}
      <ListCard
        tint="muted"
        icon={<CheckCircle />}
        title="Needs you"
        className="xl:order-1"
      >
        {needs.length === 0 ? (
          <p className="rounded-inner bg-muted/60 px-3 py-6 text-center text-small text-muted-foreground">
            Nothing needs you right now.
          </p>
        ) : (
          needs.map((n) => {
            const Icon = NEED_ICON[n.icon];
            return (
              <Item key={n.id} variant="muted" size="sm" asChild>
                <Link href={withQuery(n.href)}>
                  <ItemMedia>
                    <Icon className="size-5" />
                  </ItemMedia>
                  <ItemContent className="min-w-0">
                    <ItemTitle className="text-small font-semibold">
                      {n.title}
                    </ItemTitle>
                    <ItemDescription className="text-caption">
                      {n.detail}
                    </ItemDescription>
                  </ItemContent>
                  <ItemActions>
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </ItemActions>
                </Link>
              </Item>
            );
          })
        )}
      </ListCard>

      <ListCard
        tint="info"
        icon={<Eye />}
        title="Top clips"
        className="xl:order-2"
      >
        {p.topClips.length === 0 ? (
          <p className="rounded-inner bg-muted/60 px-3 py-6 text-center text-small text-muted-foreground">
            No approved clips in this range yet.
          </p>
        ) : (
          <div className="flex flex-col divide-y divide-hairline rounded-inner bg-background px-3">
            {p.topClips.map((c) => (
              <div key={c.id} className="flex items-center gap-3 py-3">
                <span
                  aria-hidden
                  className="h-11 w-8 shrink-0 rounded-thumb"
                  style={{
                    backgroundImage: `linear-gradient(160deg, hsl(${c.coverHue} 55% 30%), hsl(${c.coverHue + 30} 65% 55%))`,
                  }}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-small font-semibold">{c.title}</p>
                  <p className="truncate text-caption text-muted-foreground">
                    {c.creatorName}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-small font-semibold tabular-nums">
                    {formatCompact(c.views)} views
                  </p>
                  <p className="text-caption text-muted-foreground tabular-nums">
                    {c.costPer1kCents === null
                      ? "—"
                      : `${formatUSD(c.costPer1kCents)} per 1K`}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </ListCard>

      <ListCard
        tint="success"
        icon={<Megaphone />}
        title="Campaigns"
        className="xl:order-3"
        footer={
          <Link
            href="/b/campaigns"
            className="tap-target flex items-center gap-0.5 self-start text-small font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            See all campaigns
            <ChevronRight className="size-4" />
          </Link>
        }
      >
        {campaigns.map((c) => (
          <Item key={c.id} variant="muted" size="sm" asChild>
            <Link href={c.href}>
              <ItemMedia>
                <span
                  aria-hidden
                  className="block size-9 rounded-thumb"
                  style={{
                    backgroundImage: `linear-gradient(135deg, ${c.banner.from}, ${c.banner.to})`,
                  }}
                />
              </ItemMedia>
              <ItemContent className="min-w-0">
                <ItemTitle className="w-full text-small font-semibold">
                  {/* Two lines: campaign names often differ only at the end ("season 4", "season 5"). */}
                  <span className="line-clamp-2 min-w-0">{c.title}</span>
                </ItemTitle>
                <ItemDescription className="flex min-w-0 items-center gap-1.5 text-caption">
                  <Badge
                    variant={STATUS[c.status].variant}
                    className="shrink-0"
                  >
                    {STATUS[c.status].label}
                  </Badge>
                  <span className="truncate">{c.detail}</span>
                </ItemDescription>
              </ItemContent>
              <ItemActions>
                <ChevronRight className="size-4 text-muted-foreground" />
              </ItemActions>
            </Link>
          </Item>
        ))}
      </ListCard>
    </div>
  );
}

// The live budgets right now (not the range): a ring for how much is used, where every dollar
// is, how long the rest lasts, and the second sale (Add budget). Amounts are what the brand pays,
// our fee included, like every other money figure on Home (paid out + owed = Spent).
function BudgetNow({ budgets: b }: { budgets: LiveBudgets }) {
  const withQuery = useQueryHref();
  if (b.budgetCents === 0) return null;
  const used = b.budgetCents - b.leftCents;
  const usedPercent = Math.round((used / b.budgetCents) * 100);
  const paid = budgetPartsWithFee(b);
  const parts = [
    { label: "Paid out", cents: paid.paidOutCents, dot: "bg-foreground" },
    {
      label: "Owed to creators",
      cents: paid.owedCents,
      dot: "bg-foreground/45",
    },
    {
      label: "Waiting for review",
      cents: paid.waitingCents,
      dot: "bg-warning",
    },
    { label: "Left", cents: paid.leftCents, dot: "bg-foreground/15" },
  ];
  return (
    <article
      aria-labelledby="budget-now"
      className="flex flex-col gap-4 rounded-card bg-card p-4 sm:p-5"
    >
      <div className="flex items-center gap-1.5">
        <h2
          id="budget-now"
          className="text-subhead leading-6 font-semibold tracking-[-0.01em]"
        >
          Budget right now
        </h2>
        <InfoTip label="Budget right now">
          Your live campaigns, 10% fee included. Days left assume this
          week&apos;s pace.
        </InfoTip>
      </div>
      <div className="flex items-center gap-5">
        <ScoreRing
          value={usedPercent}
          label="Used"
          display={`${usedPercent}%`}
          className="size-24 sm:size-28"
        />
        <dl className="flex min-w-0 flex-1 flex-col gap-2">
          {parts.map((x) => (
            <div
              key={x.label}
              className="flex items-baseline justify-between gap-3"
            >
              <dt className="flex min-w-0 items-center gap-1.5 text-caption text-muted-foreground">
                <span
                  aria-hidden
                  className={cn("size-2 shrink-0 rounded-full", x.dot)}
                />
                {x.label}
              </dt>
              <dd className="shrink-0 text-small font-semibold tabular-nums">
                {formatUSD(x.cents)}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="mt-auto flex flex-col gap-3 border-t border-hairline pt-4 min-[400px]:flex-row min-[400px]:items-center min-[400px]:justify-between">
        <p className="text-small">
          {b.runwayDays === null ? (
            "No spend this week, so no pace to project yet."
          ) : (
            <>
              Lasts about{" "}
              <span className="font-semibold">{b.runwayDays} more days</span>.
            </>
          )}
        </p>
        {/* Adding budget is funding: brand yellow (DESIGN.md → Buttons). */}
        <Button variant="brand" asChild className="shrink-0">
          <Link href={withQuery(b.addBudgetHref)}>
            <Plus />
            Add budget
          </Link>
        </Button>
      </div>
    </article>
  );
}

// One number in Campaign health: label, value and its trend line. Phones and tablets show one small
// badge and keep everything else one tap away (the whole card opens the bottom drawer). Desktop shows
// four separate cards, the trend line beside the number at a fixed width (never stretched), and the
// supporting lines at the bottom; a click opens the same details in a small panel, and the ⓘ shows
// the definition on hover.
function MetricCard({
  label,
  info,
  value,
  badge,
  desktopLines,
  trend,
  details,
  action,
}: {
  label: string;
  info: string;
  value: string;
  badge?: React.ReactNode;
  desktopLines?: React.ReactNode;
  trend?: { unit: "views" | "cents"; data: { day: string; value: number }[] };
  details: (string | null)[];
  action?: { label: string; href: string };
}) {
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();
  const lines = details.filter((l): l is string => Boolean(l));
  return (
    <article className="relative flex min-w-0 flex-col gap-2 rounded-card bg-card p-3.5 transition-colors hover:bg-muted/40 sm:p-4 lg:grid lg:grid-cols-[minmax(0,1fr)_7rem] lg:grid-rows-[auto_auto_1fr] lg:gap-x-4">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`${label}: details`}
        className="absolute inset-0 outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
      />
      <div className="pointer-events-none relative flex min-w-0 items-center gap-1.5 lg:col-span-2">
        <h3 className="truncate text-small text-muted-foreground">{label}</h3>
        <span className="pointer-events-auto inline-flex">
          <InfoTip label={label} decorative={isMobile}>
            {info}
          </InfoTip>
        </span>
      </div>
      <div className="pointer-events-none relative flex min-w-0 flex-col items-start gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-2">
        <p className="truncate text-stat font-semibold tracking-[-0.02em] tabular-nums">
          {value}
        </p>
        {badge && <span className="lg:hidden">{badge}</span>}
      </div>
      {/* Phones: full width under the number. Desktop: beside the number at a fixed width, so a wide
          screen never stretches (and flattens) the trend. */}
      {trend && (
        <div className="pointer-events-none relative lg:self-center">
          <TrendChart
            kind="spark"
            unit={trend.unit}
            data={trend.data}
            className="h-8 w-full lg:h-10"
          />
        </div>
      )}
      {/* Desktop shows the supporting lines under the graph; phones keep the badge and open the drawer. */}
      {desktopLines && (
        <div className="relative mt-auto hidden flex-col gap-0.5 text-caption lg:col-span-2 lg:flex lg:self-end">
          {desktopLines}
        </div>
      )}
      <ResponsiveDialog
        open={open}
        onOpenChange={setOpen}
        title={label}
        description={info}
        footer={
          <>
            {action && (
              <Button asChild>
                <Link href={action.href}>{action.label}</Link>
              </Button>
            )}
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Got it
            </Button>
          </>
        }
      >
        {lines.length > 0 && (
          <ul className="flex flex-col gap-2 text-body">
            {lines.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        )}
      </ResponsiveDialog>
    </article>
  );
}

/** The change as a line, for desktop: "↘ 61% vs before". Up in green, down muted; Spent stays neutral. */
function ChangeLine({
  share,
  neutral,
}: {
  share: number | null;
  neutral?: boolean;
}) {
  if (share === null || !Number.isFinite(share))
    return (
      <span className="text-muted-foreground">Nothing to compare yet</span>
    );
  const up = share >= 0;
  const Arrow = up ? TrendUp : TrendDown;
  return (
    <span className="inline-flex items-center gap-1">
      <Arrow
        className={cn(
          "size-3.5",
          !neutral && up ? "text-success" : "text-muted-foreground",
        )}
      />
      <span className="font-medium tabular-nums">
        {Math.abs(Math.round(share * 100))}%
      </span>
      <span className="text-muted-foreground">vs before</span>
    </span>
  );
}

/** A small change badge, "↘ 61%": up in green, down muted (a quieter month isn't an alarm). Spent stays neutral. */
function Delta({
  share,
  neutral,
}: {
  share: number | null;
  neutral?: boolean;
}) {
  if (share === null || !Number.isFinite(share)) return null;
  const up = share >= 0;
  const Arrow = up ? TrendUp : TrendDown;
  return (
    <Badge
      variant={!neutral && up ? "success" : "secondary"}
      className="gap-0.5 tabular-nums"
    >
      <Arrow className="size-3" />
      {Math.abs(Math.round(share * 100))}%
    </Badge>
  );
}

/** The same change in words, for the details drawer. */
function changeSentence(
  share: number | null,
  before: string | null,
): string | null {
  if (share === null || !Number.isFinite(share) || !before) return null;
  const pct = Math.abs(Math.round(share * 100));
  return share >= 0 ? `Up ${pct}% on ${before}.` : `Down ${pct}% on ${before}.`;
}

// Bionis's insight card: a soft tint of the card's colour fading down from the header, then rows.
const TINT = {
  muted:
    "bg-[linear-gradient(180deg,color-mix(in_oklab,var(--foreground)_6%,var(--card))_0%,var(--card)_110px)]",
  info: "bg-[linear-gradient(180deg,color-mix(in_oklab,var(--info)_10%,var(--card))_0%,var(--card)_110px)]",
  success:
    "bg-[linear-gradient(180deg,color-mix(in_oklab,var(--success)_10%,var(--card))_0%,var(--card)_110px)]",
} as const;

function ListCard({
  tint,
  icon,
  title,
  className,
  footer,
  children,
}: {
  tint: keyof typeof TINT;
  icon: React.ReactNode;
  title: string;
  className?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className={cn(
        "flex min-w-0 flex-col gap-4 rounded-card border border-card-border p-4",
        TINT[tint],
        className,
      )}
    >
      <div className="flex items-center gap-2">
        <IconTile tone={tint} size="sm" className="size-7 [&_svg]:size-4">
          {icon}
        </IconTile>
        <h2 className="text-subhead leading-6 font-semibold tracking-[-0.01em]">
          {title}
        </h2>
      </div>
      <div className="flex flex-1 flex-col gap-2">{children}</div>
      {footer}
    </section>
  );
}
