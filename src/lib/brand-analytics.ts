// Brand Analytics: one set of numbers for Analytics, brand Home, the campaign page, Copy summary and
// the CSV (docs/designs/brand-analytics.md). Pure: it takes per-clip daily records and campaign
// terms, and never reads sample data itself, so the engine (E4) feeds the same functions later.

import { brandCostCents, costPerEngagementCents, effectiveCpmCents, engagementRate, HIT_VIEWS, hitRate, listCostCents, paidViews, runwayDays, viewsPerClip } from "@/lib/brand-math";
import { estimateClipEarnings } from "@/lib/campaign-math";
import { addDays, dayKey, eachDay } from "@/lib/date-range";
import type { Platform, PlatformRate } from "@/lib/sample-data";

/** Clips stop earning 30 days after submission (FOUNDATION §2). */
export const EARNING_WINDOW_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

export type ClipOutcome = "approved" | "waiting" | "rejected";

/** One clip's change on one day (brand time zone), from the rise between reads. */
export type ClipDay = {
  day: string;
  /** Counted views: inside the earning window and before a rejection. */
  views: number;
  /** Every view TikTok added that day, counted or not (engagement is measured on these). */
  totalViews: number;
  likes: number;
  comments: number;
  shares: number;
  /** Creator earnings for that day's counted views, before our fee. */
  earnedCents: number;
};

export type AnalyticsClip = {
  id: string;
  campaignId: string;
  platform: Platform;
  creatorName: string;
  handle: string;
  title: string;
  coverHue: number;
  submittedAt: Date;
  /** The brand-time-zone day it was submitted (stored once; the posts chart counts by it). */
  submittedDay: string;
  decidedAt: Date | null;
  outcome: ClipOutcome;
  /** Deleted or private on TikTok: keeps the views of its last good read. */
  removed: boolean;
  lastReadAt: Date;
  days: ClipDay[];
};

/** One read of a clip's running totals on TikTok. */
export type ClipRead = { at: Date; views: number; likes: number; comments: number; shares: number };

/**
 * The engine's read contract (E4): TikTok gives running totals, so a day's numbers are the rises between
 * reads, put on the brand-time-zone day of the later read. A total only counts past its highest
 * earlier reading, so a dip and recovery is never counted twice. Views count while the clip is in its
 * earning window and before any rejection (cut at the first read after); earnings follow the counted
 * views through the campaign's rate, minimum and cap.
 */
export function daysFromReads(reads: ClipRead[], opts: { submittedAt: Date; rejectedAt?: Date | null; terms: PlatformRate; timeZone?: string }): ClipDay[] {
  const windowEnd = opts.submittedAt.getTime() + EARNING_WINDOW_DAYS * DAY_MS;
  const cutAt = Math.min(windowEnd, opts.rejectedAt ? opts.rejectedAt.getTime() : Infinity);
  const byDay = new Map<string, ClipDay>();
  const high = { views: 0, likes: 0, comments: 0, shares: 0 };
  let counted = 0;
  let cut = false;
  const sorted = [...reads].sort((a, b) => a.at.getTime() - b.at.getTime());
  for (const r of sorted) {
    const rise = (k: keyof typeof high) => {
      const d = Math.max(0, r[k] - high[k]);
      high[k] = Math.max(high[k], r[k]);
      return d;
    };
    const total = rise("views");
    const likes = rise("likes");
    const comments = rise("comments");
    const shares = rise("shares");
    const countable = cut ? 0 : total;
    if (r.at.getTime() >= cutAt) cut = true;
    const before = estimateClipEarnings(counted, opts.terms);
    counted += countable;
    const earned = estimateClipEarnings(counted, opts.terms) - before;
    const key = dayKey(r.at, opts.timeZone);
    const d = byDay.get(key) ?? { day: key, views: 0, totalViews: 0, likes: 0, comments: 0, shares: 0, earnedCents: 0 };
    d.views += countable;
    d.totalViews += total;
    d.likes += likes;
    d.comments += comments;
    d.shares += shares;
    d.earnedCents += earned;
    byDay.set(key, d);
  }
  return [...byDay.values()].filter((d) => d.totalViews + d.likes + d.comments + d.shares > 0);
}

export type AnalyticsCampaign = { id: string; title: string; budgetCents: number; rates: Partial<Record<Platform, PlatformRate>> };

/** Paid: approved clips only. Pending: approved and waiting. Rejected clips never count here. */
export type MoneyMode = "paid" | "pending";

export type AnalyticsFilter = {
  /** null = all campaigns. */
  campaignId: string | null;
  mode: MoneyMode;
  /** null = every platform. */
  platforms: Platform[] | null;
  /** First and last day, both included; `from` null = all time. */
  from: string | null;
  to: string;
};

export type SeriesPoint = { day: string; views: number; likes: number; comments: number; shares: number; spentCents: number; posts: number };

type DayTotals = { views: number; likes: number; comments: number; shares: number; earned: number };
function addDay(p: DayTotals, d: ClipDay, sign: 1 | -1) {
  p.views += sign * d.views;
  p.likes += sign * d.likes;
  p.comments += sign * d.comments;
  p.shares += sign * d.shares;
  p.earned += sign * d.earnedCents;
}

/** Everything Analytics and Home show for one filter. */
export function analyticsSummary(clips: AnalyticsClip[], campaigns: AnalyticsCampaign[], f: AnalyticsFilter) {
  const inScope = clips.filter((c) => (f.campaignId === null || c.campaignId === f.campaignId) && (f.platforms === null || f.platforms.includes(c.platform)));
  const counts = (c: AnalyticsClip) => c.outcome === "approved" || (f.mode === "pending" && c.outcome === "waiting");
  let from = f.from;
  if (from === null) {
    from = f.to;
    for (const c of inScope) for (const d of c.days) if (d.day < from) from = d.day;
  }
  const to = f.to;
  const rates = new Map(campaigns.map((k) => [k.id, k.rates]));

  const series = new Map(eachDay(from, to).map((day) => [day, { day, views: 0, likes: 0, comments: 0, shares: 0, spentCents: 0, posts: 0, earned: 0 }]));
  let views = 0;
  let totalViews = 0;
  let likes = 0;
  let comments = 0;
  let shares = 0;
  let earned = 0;
  let waitingEarned = 0;
  let paid = 0;
  let list = 0;
  let rateWeighted = 0;
  const submissions = { total: 0, approved: 0, waiting: 0, rejected: 0 };
  const shown: { clip: AnalyticsClip; views: number; earnedCents: number; likes: number; comments: number; shares: number; engagements: number; totalViews: number; allTimeViews: number }[] = [];

  for (const c of inScope) {
    const posted = c.submittedDay;
    if (posted >= from && posted <= to) {
      submissions.total += 1;
      submissions[c.outcome] += 1;
    }
    const counted = counts(c);
    if (!counted && c.outcome !== "waiting") continue;
    let cViews = 0;
    let cEarned = 0;
    let cTotal = 0;
    let cLikes = 0;
    let cComments = 0;
    let cShares = 0;
    let allTimeViews = 0;
    for (const d of c.days) {
      if (d.day > to) continue;
      allTimeViews += d.views;
      if (d.day < from) continue;
      cViews += d.views;
      cEarned += d.earnedCents;
      cTotal += d.totalViews;
      cLikes += d.likes;
      cComments += d.comments;
      cShares += d.shares;
      if (counted) addDay(series.get(d.day)!, d, 1);
    }
    if (c.outcome === "waiting") waitingEarned += cEarned;
    if (!counted) continue;
    if (cViews === 0) {
      // Not in range after all (no counted views): take its days back off the chart.
      for (const d of c.days) if (d.day >= from && d.day <= to) addDay(series.get(d.day)!, d, -1);
      continue;
    }
    const rate = rates.get(c.campaignId)?.[c.platform]?.rateCents ?? 0;
    views += cViews;
    totalViews += cTotal;
    likes += cLikes;
    comments += cComments;
    shares += cShares;
    earned += cEarned;
    paid += paidViews(cEarned, rate);
    list += listCostCents(cViews, rate);
    rateWeighted += cViews * rate;
    const postedOn = series.get(posted);
    if (postedOn) postedOn.posts += 1;
    shown.push({ clip: c, views: cViews, earnedCents: cEarned, likes: cLikes, comments: cComments, shares: cShares, engagements: cLikes + cComments + cShares, totalViews: cTotal, allTimeViews });
  }
  const engagements = likes + comments + shares;
  // Fee-included day amounts from running totals, so the days add up to the total to the cent.
  let run = 0;
  for (const p of series.values()) {
    const before = brandCostCents(run);
    run += p.earned;
    p.spentCents = brandCostCents(run) - before;
  }

  const spentCents = brandCostCents(earned);
  const approved = shown.filter((s) => s.clip.outcome === "approved");
  return {
    from,
    to,
    series: [...series.values()].map((p): SeriesPoint => ({ day: p.day, views: p.views, likes: p.likes, comments: p.comments, shares: p.shares, spentCents: p.spentCents, posts: p.posts })),
    views,
    paidViews: Math.min(views, paid),
    freeViews: Math.max(0, views - paid),
    totalViews,
    likes,
    comments,
    shares,
    engagements,
    spentCents,
    spentBeforeFeeCents: earned,
    waitingCents: brandCostCents(waitingEarned),
    /** eCPM: what 1,000 views really cost, our fee included. */
    ecpmCents: effectiveCpmCents(spentCents, views),
    ecpmBeforeFeeCents: effectiveCpmCents(earned, views),
    /** CPM: the rate the brand set, weighted by views when campaigns differ. */
    cpmCents: views > 0 ? Math.round(rateWeighted / views) : null,
    listCents: list,
    listPer1kCents: effectiveCpmCents(list, views),
    engagementRate: engagementRate(engagements, totalViews),
    costPerEngagementCents: costPerEngagementCents(spentCents, engagements),
    hitRate: hitRate(approved.filter((s) => s.allTimeViews >= HIT_VIEWS).length, approved.length),
    viewsPerApprovedClip: viewsPerClip(approved.reduce((s, a) => s + a.views, 0), approved.length),
    approvedClips: approved.length,
    submissions,
    clips: shown
      .sort((a, b) => b.views - a.views)
      .map((s) => ({
        id: s.clip.id,
        campaignId: s.clip.campaignId,
        platform: s.clip.platform,
        creatorName: s.clip.creatorName,
        handle: s.clip.handle,
        title: s.clip.title,
        coverHue: s.clip.coverHue,
        outcome: s.clip.outcome,
        removed: s.clip.removed,
        postedDay: s.clip.submittedDay,
        views: s.views,
        totalViews: s.totalViews,
        likes: s.likes,
        comments: s.comments,
        shares: s.shares,
        engagements: s.engagements,
        spentCents: brandCostCents(s.earnedCents),
        spentBeforeFeeCents: s.earnedCents,
        ecpmCents: effectiveCpmCents(brandCostCents(s.earnedCents), s.views),
        engagementRate: engagementRate(s.engagements, s.totalViews),
      })),
  };
}
export type AnalyticsSummary = ReturnType<typeof analyticsSummary>;

/** Change against the comparison period, as a share. Null when there's nothing to compare. */
export function change(current: number | null, previous: number | null | undefined): number | null {
  if (current === null || previous === null || previous === undefined || previous <= 0) return null;
  return current / previous - 1;
}

/**
 * When the budget runs out at the last seven days' pace: budget left ÷ average daily spend (approved
 * and waiting, before fee, the same basis as the budget). Ignores the page's range and filters. Null
 * with no spend in the last seven days.
 */
export function budgetPace(clips: AnalyticsClip[], campaignIds: string[], leftCents: number, today: string) {
  const start = addDays(today, -6);
  const lastSeven = clips
    .filter((c) => campaignIds.includes(c.campaignId) && c.outcome !== "rejected")
    .flatMap((c) => c.days)
    .filter((d) => d.day >= start && d.day <= today)
    .reduce((s, d) => s + d.earnedCents, 0);
  const runway = runwayDays(leftCents, lastSeven);
  return {
    lastSevenDaysCents: lastSeven,
    runwayDays: runway,
    runsOutOn: runway === null ? null : addDays(today, runway),
  };
}

export type SeriesGroup = "day" | "week" | "month";

/** The chart's grouping when the brand hasn't picked one: days up to 90, then weeks; months past ~400 days. */
export function autoGroup(days: number): SeriesGroup {
  return days > 400 ? "month" : days > 90 ? "week" : "day";
}

/**
 * Adds days into weeks (starting Monday) or calendar months. Each bucket is labelled with its first
 * day inside the range, so a partial first week shows its real start date.
 */
export function groupSeries(series: SeriesPoint[], group: SeriesGroup): SeriesPoint[] {
  if (group === "day") return series;
  const buckets = new Map<string, SeriesPoint>();
  for (const p of series) {
    let key: string;
    if (group === "month") key = p.day.slice(0, 7);
    else {
      const weekday = (new Date(`${p.day}T00:00:00Z`).getUTCDay() + 6) % 7; // Monday = 0
      key = addDays(p.day, -weekday);
    }
    const b = buckets.get(key);
    if (!b) buckets.set(key, { ...p });
    else {
      b.views += p.views;
      b.likes += p.likes;
      b.comments += p.comments;
      b.shares += p.shares;
      b.spentCents += p.spentCents;
      b.posts += p.posts;
    }
  }
  return [...buckets.values()];
}

/** Running totals, for the Cumulative view. */
export function cumulative(series: SeriesPoint[]): SeriesPoint[] {
  const run = { views: 0, likes: 0, comments: 0, shares: 0, spentCents: 0, posts: 0 };
  return series.map((p) => {
    run.views += p.views;
    run.likes += p.likes;
    run.comments += p.comments;
    run.shares += p.shares;
    run.spentCents += p.spentCents;
    run.posts += p.posts;
    return { day: p.day, ...run };
  });
}
