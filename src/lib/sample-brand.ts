// SAMPLE: the brand side's data until the engine exists (E1–E6). One brand per account in v1.
// Studio Nine's live campaign is the same one creators see on Discover, so both sides agree.

import { brandCostCents, effectiveCpmCents, freeViews, listCostCents, runwayDays, savedShare } from "@/lib/brand-math";
import { estimateClipEarnings } from "@/lib/campaign-math";
import { BRAND_REVIEW_HOURS } from "@/lib/clip-status";
import { getSampleCampaign, SAMPLE_NOW, type Campaign, type Platform } from "@/lib/sample-data";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const hoursAgo = (h: number) => new Date(SAMPLE_NOW.getTime() - h * HOUR);

export const sampleBrand = {
  name: "Studio Nine",
  hue: 262,
  verified: true,
  website: "studionine.fm",
  industry: "Business",
  country: "Nigeria",
  description: "A podcast studio in Lagos making long-form conversations with founders.",
  businessVerified: true, // KYB by the payment partner, before the first funded campaign
  billingEmail: "accounts@studionine.fm", // every invoice and receipt goes here (one login per brand in v1)
};

/** What the brand sees about each of its campaigns. "draft" and "awaiting_payment" exist only on
 * the brand side: a campaign waiting for its bank transfer goes live when an admin confirms it. */
export type BrandCampaignStatus = "draft" | "awaiting_payment" | "live" | "paused" | "ended";

export type BrandCampaign = {
  campaign: Campaign;
  status: BrandCampaignStatus;
  clips: number;
  views: number;
};

/** A clip waiting for the brand's decision (48 hours from submission, then automatic approval). */
export type PendingReview = {
  id: string;
  campaignId: string;
  creatorName: string;
  platform: Platform;
  title: string;
  coverHue: number;
  submittedAt: Date;
  views: number;
};

// Only TikTok pays in v1, so the brand side sets TikTok terms only (other platforms: "coming soon").
const tiktokOnly = (c: Campaign): Campaign => ({ ...c, platforms: ["tiktok"], rates: { tiktok: c.rates.tiktok } });

const live = tiktokOnly(getSampleCampaign("studio-nine-s4")!);

const draft: Campaign = {
  ...live,
  id: "studio-nine-s5",
  title: "Clip the Founders Podcast, season 5",
  brief: "Season 5 drops next month: the same format, sharper hooks. Draft: not funded yet.",
  budgetCents: 300_000,
  spentCents: 0,
  creators: 0,
  launchedAt: SAMPLE_NOW,
  joined: false,
  banner: { from: "#1e3a8a", to: "#7c3aed" },
};

const awaitingPayment: Campaign = {
  ...draft,
  id: "studio-nine-live",
  title: "Clip the Founders Podcast live show, Lagos",
  brief: "One night, five founders on stage. Funded by bank transfer; goes live when the transfer lands.",
  budgetCents: 50_000,
  banner: { from: "#7c2d12", to: "#db2777" },
};

const ended: Campaign = {
  ...live,
  id: "studio-nine-s3",
  title: "Clip the Founders Podcast, season 3",
  state: "ended",
  budgetCents: 250_000,
  spentCents: 250_000,
  creators: 58,
  launchedAt: new Date(SAMPLE_NOW.getTime() - 70 * DAY),
  joined: false,
  banner: { from: "#3b0764", to: "#a21caf" },
};

export const sampleBrandCampaigns: BrandCampaign[] = [
  { campaign: live, status: "live", clips: 112, views: 1_100_000 },
  { campaign: awaitingPayment, status: "awaiting_payment", clips: 0, views: 0 },
  { campaign: draft, status: "draft", clips: 0, views: 0 },
  { campaign: ended, status: "ended", clips: 204, views: 1_930_000 },
];

export const samplePendingReviews: PendingReview[] = [
  { id: "r1", campaignId: live.id, creatorName: "Kingsley Eze", platform: "tiktok", title: "The hire that almost sank us", coverHue: 262, submittedAt: hoursAgo(41), views: 18_400 },
  { id: "r2", campaignId: live.id, creatorName: "Vee Mensah", platform: "tiktok", title: "Why we said no to $2M", coverHue: 300, submittedAt: hoursAgo(20), views: 6_200 },
  { id: "r3", campaignId: live.id, creatorName: "Clippifi creator", platform: "tiktok", title: "Founders, stop doing this", coverHue: 230, submittedAt: hoursAgo(5), views: 1_150 },
];

/** Hours until a review is due (decided automatically after that). */
export function reviewDueInHours(review: PendingReview, now = SAMPLE_NOW): number {
  const due = review.submittedAt.getTime() + BRAND_REVIEW_HOURS * HOUR;
  return Math.max(0, Math.ceil((due - now.getTime()) / HOUR));
}


// ── Performance (brand Home) ───────────────────────────────────────────────────────────
// SAMPLE: the engine builds these from daily view snapshots per clip and the ledger (E1/E3).

export type PerformanceRange = "7d" | "30d" | "all";
export const RANGE_DAYS: Record<PerformanceRange, number | null> = { "7d": 7, "30d": 30, all: null };

/** One campaign's verified views and approved creator earnings on one day. */
type DailyStat = { campaignId: string; day: Date; views: number; earnedCents: number };

/** Spreads a campaign's totals over its active days, rising with day-to-day ups and downs, ending `endDaysAgo`. */
function spread(campaignId: string, endDaysAgo: number, days: number, views: number, earnedCents: number): DailyStat[] {
  const weight = (i: number) => (i + 1) * (1 + 0.25 * Math.sin(i * 0.75));
  const total = Array.from({ length: days }, (_, i) => weight(i)).reduce((t, w) => t + w, 0);
  let v = 0;
  let e = 0;
  return Array.from({ length: days }, (_, i) => {
    const last = i === days - 1;
    const dayViews = last ? views - v : Math.round((views * weight(i)) / total);
    const dayEarned = last ? earnedCents - e : Math.round((earnedCents * weight(i)) / total);
    v += dayViews;
    e += dayEarned;
    return { campaignId, day: new Date(SAMPLE_NOW.getTime() - (endDaysAgo + days - 1 - i) * DAY), views: dayViews, earnedCents: dayEarned };
  });
}

// SAMPLE: season 4's totals spread over its first four weeks so the brand charts have a line to draw.
const sampleDaily: DailyStat[] = [
  ...spread(live.id, 0, 26, 1_100_000, live.spentCents),
  ...spread(ended.id, 40, 30, 1_930_000, ended.spentCents),
];

export type TopClip = {
  id: string;
  campaignId: string;
  creatorName: string;
  title: string;
  coverHue: number;
  postedAt: Date;
  views: number;
  earnedCents: number;
};

export const sampleTopClips: TopClip[] = [
  { id: "t1", campaignId: live.id, creatorName: "Ada Okafor", title: "Nobody tells you the first hire is the hardest", coverHue: 262, postedAt: hoursAgo(50), views: 182_400, earnedCents: 10_000 },
  { id: "t2", campaignId: live.id, creatorName: "Vee Mensah", title: "We said no to $2M and here's why", coverHue: 300, postedAt: hoursAgo(40), views: 61_200, earnedCents: 9_180 },
  { id: "t3", campaignId: live.id, creatorName: "Kingsley Eze", title: "The one meeting that saved the company", coverHue: 220, postedAt: hoursAgo(30), views: 48_900, earnedCents: 7_335 },
  { id: "t4", campaignId: ended.id, creatorName: "Tobi Adeyemi", title: "Founders, stop pitching like this", coverHue: 320, postedAt: hoursAgo(55 * 24), views: 240_000, earnedCents: 10_000 },
];

const campaignRate = (id: string) => sampleBrandCampaigns.find((c) => c.campaign.id === id)?.campaign.rates.tiktok?.rateCents ?? 0;

/** The performance summary for a range: every number brand Home shows for it. */
export function brandPerformance(range: PerformanceRange, now = SAMPLE_NOW) {
  const days = RANGE_DAYS[range];
  const since = days === null ? -Infinity : now.getTime() - days * DAY;
  const stats = sampleDaily.filter((d) => d.day.getTime() > since);
  const byCampaign = new Map<string, { views: number; earned: number }>();
  for (const d of stats) {
    const c = byCampaign.get(d.campaignId) ?? { views: 0, earned: 0 };
    byCampaign.set(d.campaignId, { views: c.views + d.views, earned: c.earned + d.earnedCents });
  }
  let views = 0;
  let earned = 0;
  let free = 0;
  let list = 0;
  for (const [id, c] of byCampaign) {
    views += c.views;
    earned += c.earned;
    free += freeViews(c.views, c.earned, campaignRate(id));
    list += listCostCents(c.views, campaignRate(id));
  }
  const spentCents = brandCostCents(earned);
  // One point per day in the range (all time: from the first day with data), for the charts.
  const first = days === null ? Math.min(...sampleDaily.map((d) => d.day.getTime())) : now.getTime() - (days - 1) * DAY;
  const series = Array.from({ length: Math.round((now.getTime() - first) / DAY) + 1 }, (_, i) => {
    const day = new Date(first + i * DAY).toISOString().slice(0, 10);
    const on = stats.filter((d) => d.day.toISOString().slice(0, 10) === day);
    return { day, views: on.reduce((t, d) => t + d.views, 0), spentCents: brandCostCents(on.reduce((t, d) => t + d.earnedCents, 0)) };
  });
  return {
    series,
    views,
    spentCents,
    costPer1kCents: effectiveCpmCents(spentCents, views),
    listPer1kCents: effectiveCpmCents(list, views),
    saved: savedShare(spentCents, list),
    freeViews: free,
    topClips: sampleTopClips
      .filter((c) => c.postedAt.getTime() > since)
      .sort((a, b) => b.views - a.views)
      .slice(0, 3)
      .map((c) => ({ ...c, costPer1kCents: effectiveCpmCents(brandCostCents(c.earnedCents), c.views) })),
  };
}
export type BrandPerformance = ReturnType<typeof brandPerformance>;

/** The same numbers for the period just before the range (no "before" for all time). */
export function previousPerformance(range: PerformanceRange, now = SAMPLE_NOW) {
  const days = RANGE_DAYS[range];
  if (days === null) return null;
  const p = brandPerformance(range, new Date(now.getTime() - days * DAY));
  return { views: p.views, spentCents: p.spentCents, costPer1kCents: p.costPer1kCents, freeViews: p.freeViews };
}
export type PreviousPerformance = ReturnType<typeof previousPerformance>;

/** Clips waiting for the brand's review: their views and what they've earned so far. */
export function waitingForReview(now = SAMPLE_NOW) {
  const terms = live.rates.tiktok!;
  return {
    views: samplePendingReviews.reduce((s, r) => s + r.views, 0),
    earnedCents: samplePendingReviews.reduce((s, r) => s + estimateClipEarnings(r.views, terms), 0),
    nextAutoApproveHours: samplePendingReviews.length > 0 ? Math.min(...samplePendingReviews.map((r) => reviewDueInHours(r, now))) : null,
  };
}

/**
 * Live campaigns' budgets right now: paid out, owed to creators (approved, not yet paid out),
 * held for clips waiting for review, and left, plus how long what's left lasts at this week's pace.
 */
export function liveBudgets(now = SAMPLE_NOW) {
  const lives = sampleBrandCampaigns.filter((c) => c.status === "live" || c.status === "paused");
  const budgetCents = lives.reduce((s, c) => s + c.campaign.budgetCents, 0);
  const spent = lives.reduce((s, c) => s + c.campaign.spentCents, 0);
  const paidOutCents = Math.round(spent * 0.67); // SAMPLE: two-thirds already settled and paid
  const waitingCents = waitingForReview(now).earnedCents;
  const leftCents = Math.max(0, budgetCents - spent - waitingCents);
  const weekAgo = now.getTime() - 7 * DAY;
  const lastSevenDays = sampleDaily
    .filter((d) => lives.some((c) => c.campaign.id === d.campaignId) && d.day.getTime() > weekAgo)
    .reduce((s, d) => s + d.earnedCents, 0);
  return {
    budgetCents,
    paidOutCents,
    owedCents: spent - paidOutCents,
    waitingCents,
    leftCents,
    runwayDays: runwayDays(leftCents, lastSevenDays),
    addBudgetHref: lives.length === 1 ? `/b/campaigns/${lives[0].campaign.id}/fund` : "/b/campaigns",
  };
}
export type LiveBudgets = ReturnType<typeof liveBudgets>;
