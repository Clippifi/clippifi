// SAMPLE: the brand side's data until the engine exists (E1–E6). One brand per account in v1.
// Studio Nine's live campaign is the same one creators see on Discover, so both sides agree.

import { brandCostCents, effectiveCpmCents, freeViews, listCostCents, runwayDays, savedShare } from "@/lib/brand-math";
import { estimateClipEarnings } from "@/lib/campaign-math";
import { viewsToMinimum } from "@/lib/format";
import { REVIEW_DEADLINE_HOURS } from "@/lib/review";
import { getSampleCampaign, getSampleProof, SAMPLE_NOW, type Campaign, type CampaignProof, type Platform } from "@/lib/sample-data";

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
 * the brand side: a campaign waiting for its payment (a transfer on its way) goes live when the gateway confirms it. */
export type BrandCampaignStatus = "draft" | "awaiting_payment" | "live" | "paused" | "ended";

export type BrandCampaign = {
  campaign: Campaign;
  status: BrandCampaignStatus;
  clips: number;
  views: number;
};

/** A clip waiting for the brand's decision. Nothing is approved automatically: once it starts earning the brand has 72 hours, then it's overdue. */
export type PendingReview = {
  id: string;
  campaignId: string;
  creatorName: string;
  /** The creator's TikTok username (from their connected account). */
  handle: string;
  platform: Platform;
  title: string;
  coverHue: number;
  submittedAt: Date;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  /** Minutes between posting on TikTok and submitting (over 30 is refused at submission). */
  postedToSubmitMinutes: number;
  /** Something our checks noticed: views rising unusually fast, or few likes for the views. */
  warning?: "views_spike" | "low_engagement";
  /** "missing": the post is deleted or private on TikTok. Tracking stops; views counted before still count; the brand decides. */
  postStatus?: "live" | "missing";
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

// One of each state the Review page shows: overdue, a views warning, a clip that's gone from
// TikTok, and one still under the campaign's minimum views (no deadline yet).
export const samplePendingReviews: PendingReview[] = [
  { id: "r1", campaignId: live.id, handle: "kingsley.eze", creatorName: "Kingsley Eze", platform: "tiktok", title: "The hire that almost sank us", coverHue: 262, submittedAt: hoursAgo(80), views: 18_400, likes: 1_240, comments: 86, shares: 41, postedToSubmitMinutes: 6 },
  { id: "r2", campaignId: live.id, handle: "veemensah", creatorName: "Vee Mensah", platform: "tiktok", title: "Why we said no to $2M", coverHue: 300, submittedAt: hoursAgo(20), views: 6_200, likes: 512, comments: 33, shares: 12, postedToSubmitMinutes: 14 },
  { id: "r3", campaignId: live.id, handle: "foundersclips", creatorName: "Clippifi creator", platform: "tiktok", title: "Founders, stop doing this", coverHue: 230, submittedAt: hoursAgo(5), views: 1_150, likes: 74, comments: 5, shares: 1, postedToSubmitMinutes: 22 },
  { id: "r4", campaignId: live.id, handle: "ngozi.bello", creatorName: "Ngozi Bello", platform: "tiktok", title: "I hired my co-founder's sister", coverHue: 190, submittedAt: hoursAgo(30), views: 9_800, likes: 31, comments: 2, shares: 0, postedToSubmitMinutes: 9, warning: "views_spike" },
  { id: "r5", campaignId: live.id, handle: "tunde.bakare", creatorName: "Tunde Bakare", platform: "tiktok", title: "What investors actually read first", coverHue: 340, submittedAt: hoursAgo(12), views: 3_400, likes: 260, comments: 18, shares: 7, postedToSubmitMinutes: 3, postStatus: "missing" },
];

/**
 * When a waiting clip passed its campaign's minimum views (its review deadline starts then), or null.
 * Read from the clip's views as of the sample's "now", so the moment never moves as the clock runs.
 */
export function minimumReachedAt(review: PendingReview): Date | null {
  const terms = sampleBrandCampaigns.find((b) => b.campaign.id === review.campaignId)!.campaign.rates.tiktok!;
  const min = viewsToMinimum(terms.minPayoutCents, terms.rateCents);
  const point = reviewSeries(review, review.submittedAt, SAMPLE_NOW).find((p) => p.views >= min);
  return point ? new Date(point.day) : null;
}

/** The brand's review deadline for a waiting clip: 72 hours after it starts earning (none before that). */
export function reviewDueAt(review: PendingReview): Date | null {
  const reached = minimumReachedAt(review);
  return reached ? new Date(reached.getTime() + REVIEW_DEADLINE_HOURS * HOUR) : null;
}

/** How many waiting clips are overdue, and hours until the next one is due. */
export function reviewDeadlines(now = SAMPLE_NOW) {
  const dues = samplePendingReviews.map((r) => reviewDueAt(r)).filter((d): d is Date => d !== null);
  const overdue = dues.filter((d) => d.getTime() <= now.getTime()).length;
  const upcoming = dues.filter((d) => d.getTime() > now.getTime()).map((d) => Math.ceil((d.getTime() - now.getTime()) / HOUR));
  return { overdue, nextDueHours: upcoming.length > 0 ? Math.min(...upcoming) : null };
}

/**
 * SAMPLE: a clip's views since submission, one point every 3 hours, for its view curve. Likes,
 * comments and shares show as plain totals, so only views are charted. Real clips grow in a curve;
 * a "views_spike" clip sits flat, then jumps (the shape bought views make). The engine reads these
 * from the 6-hourly snapshots it stores per clip (E3).
 */
export function reviewSeries(c: { views: number; warning?: "views_spike" | "low_engagement" }, from: Date, to: Date): { day: string; views: number }[] {
  const hours = Math.max(3, (to.getTime() - from.getTime()) / HOUR);
  const steps = Math.max(2, Math.round(hours / 3));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const share = c.warning === "views_spike" ? (t < 0.8 ? 0.06 * t : 0.05 + 0.95 * ((t - 0.8) / 0.2)) : 1 - (1 - t) ** 2.2;
    return {
      day: new Date(from.getTime() + t * hours * HOUR).toISOString(),
      views: Math.round(c.views * share),
    };
  });
}

/** A decision the brand already made. Only the brand approves or rejects; Clippifi never decides for it. */
export type ReviewDecision = {
  id: string;
  campaignId: string;
  creatorName: string;
  title: string;
  coverHue: number;
  decidedAt: Date;
  handle: string;
  decision: "approved" | "rejected";
  /** For rejections: the campaign rules the clip missed, and the brand's note. */
  missedRules?: string[];
  note?: string;
  views: number;
  /** What the clip has earned so far, creator side (the page shows it fee included). */
  earnedCents: number;
};

export const sampleReviewHistory: ReviewDecision[] = [
  { id: "h1", campaignId: live.id, handle: "adaokafor", creatorName: "Ada Okafor", title: "Nobody tells you the first hire is the hardest", coverHue: 262, decidedAt: hoursAgo(26), decision: "approved", views: 182_400, earnedCents: 10_000 },
  { id: "h2", campaignId: live.id, handle: "ifeoma.nw", creatorName: "Ifeoma Nwosu", title: "Three founders, one bad week", coverHue: 20, decidedAt: hoursAgo(30), decision: "rejected", missedRules: ["Captions on every clip"], views: 2_100, earnedCents: 0 },
  { id: "h3", campaignId: live.id, handle: "veemensah", creatorName: "Vee Mensah", title: "We said no to $2M and here's why", coverHue: 300, decidedAt: hoursAgo(40), decision: "approved", views: 61_200, earnedCents: 9_180 },
  { id: "h4", campaignId: live.id, handle: "kingsley.eze", creatorName: "Kingsley Eze", title: "The one meeting that saved the company", coverHue: 220, decidedAt: hoursAgo(52), decision: "approved", views: 48_900, earnedCents: 7_335 },
  { id: "h5", campaignId: live.id, handle: "bayolawal", creatorName: "Bayo Lawal", title: "Podcast highlights #12", coverHue: 160, decidedAt: hoursAgo(70), decision: "rejected", missedRules: ["No other podcast's footage"], note: "The middle part is from another show's episode.", views: 4_800, earnedCents: 0 },
  { id: "h6", campaignId: live.id, handle: "chidi.okeke", creatorName: "Chidi Okeke", title: "What I'd tell my 25-year-old self", coverHue: 45, decidedAt: hoursAgo(96), decision: "approved", views: 12_300, earnedCents: 1_845 },
];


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
    ...reviewDeadlines(now),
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
    addBudgetHref: lives.length === 1 ? `?fund=${lives[0].campaign.id}` : "/b/campaigns",
  };
}
export type LiveBudgets = ReturnType<typeof liveBudgets>;

// ── Review (brand) ─────────────────────────────────────────────────────────────────────
// SAMPLE: what /b/submissions shows: waiting clips and past decisions in one shape, so Pending,
// Approved and Rejected use the same card. The engine builds the same shapes from submissions,
// view snapshots and the ledger. Dates are ISO strings so they pass to client components as is.

/** A short public ID for a submission (shown with a copy button; support asks for it). */
function shortCode(id: string): string {
  let h = 2166136261;
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h >>> 0).toString(16).padStart(8, "0");
}

export type ReviewStatus = "pending" | "approved" | "rejected";

/** Every clip the Review page shows, newest decisions and most urgent waits included. */
export function reviewClips(now = SAMPLE_NOW) {
  const campaignOf = (id: string) => sampleBrandCampaigns.find((b) => b.campaign.id === id)!.campaign;
  const base = (campaignId: string) => {
    const c = campaignOf(campaignId);
    const terms = c.rates.tiktok!;
    return {
      campaignId: c.id,
      campaignTitle: c.title,
      rules: c.rules,
      terms,
      minimumViews: viewsToMinimum(terms.minPayoutCents, terms.rateCents),
      leftCents: brandCostCents(Math.max(0, c.budgetCents - c.spentCents)),
    };
  };
  const pending = samplePendingReviews.map((r) => {
    const b = base(r.campaignId);
    return {
      id: r.id,
      code: shortCode(r.id),
      status: "pending" as ReviewStatus,
      decidedAt: undefined as string | undefined,
      missedRules: undefined as string[] | undefined,
      note: undefined as string | undefined,
      campaignId: b.campaignId,
      campaignTitle: b.campaignTitle,
      campaignLeftCents: b.leftCents,
      rules: b.rules,
      creatorName: r.creatorName,
      handle: r.handle,
      title: r.title,
      coverHue: r.coverHue,
      durationSec: 20 + (r.views % 40),
      submittedAt: r.submittedAt.toISOString(),
      dueAt: reviewDueAt(r)?.toISOString() ?? null,
      views: r.views,
      likes: r.likes,
      comments: r.comments,
      shares: r.shares,
      postedToSubmitMinutes: r.postedToSubmitMinutes,
      warning: r.warning,
      missing: r.postStatus === "missing",
      soFarCents: brandCostCents(estimateClipEarnings(r.views, b.terms)),
      minimumViews: b.minimumViews,
      series: reviewSeries(r, r.submittedAt, now),
    };
  });
  const past = sampleReviewHistory.map((h, i) => {
    const b = base(h.campaignId);
    // Brands usually decide within a day.
    const submittedAt = new Date(h.decidedAt.getTime() - 20 * HOUR);
    const engagement = { likes: Math.round(h.views * 0.06), comments: Math.round(h.views * 0.004), shares: Math.round(h.views * 0.002) };
    return {
      ...pending[0],
      id: h.id,
      code: shortCode(h.id),
      status: h.decision as ReviewStatus,
      decidedAt: h.decidedAt.toISOString(),
      missedRules: h.missedRules,
      note: h.note,
      campaignId: b.campaignId,
      campaignTitle: b.campaignTitle,
      campaignLeftCents: b.leftCents,
      rules: b.rules,
      creatorName: h.creatorName,
      handle: h.handle,
      title: h.title,
      coverHue: h.coverHue,
      durationSec: 18 + ((h.views + i) % 45),
      submittedAt: submittedAt.toISOString(),
      dueAt: new Date(submittedAt.getTime() + REVIEW_DEADLINE_HOURS * HOUR).toISOString() as string | null,
      views: h.views,
      ...engagement,
      postedToSubmitMinutes: 4 + ((i * 7) % 24),
      warning: undefined,
      missing: false,
      soFarCents: h.decision === "rejected" ? 0 : brandCostCents(h.earnedCents),
      minimumViews: b.minimumViews,
      series: reviewSeries({ views: h.views, ...engagement }, submittedAt, h.decision === "rejected" ? h.decidedAt : now),
    };
  });
  return [...pending, ...past];
}
export type ReviewClip = ReturnType<typeof reviewClips>[number];

// ── One campaign's page (brand, D4.4) ─────────────────────────────────────────────────
// SAMPLE: everything /b/campaigns/[id] shows for one campaign: the campaign, its clips for the
// Submissions tab, who joined, and its money for the end-and-refund summary. Same rules as
// brand Home's "Budget right now": paid out is two-thirds of what's spent; clips waiting past
// their minimum hold what they've earned; clips under the minimum hold nothing yet.

/** `image`: their TikTok profile photo, taken when they link TikTok (none before: a gradient shows). */
export type CampaignCreator = {
  handle: string;
  name: string;
  image?: string | null;
  clips: number;
  views: number;
  earnedCents: number;
  /** Their most-viewed clip here (the podium shows it; it opens in Submissions). */
  bestClip?: { title: string; coverHue: number; views: number; status: "pending" | "approved" | "rejected" };
};

export function brandCampaignPage(id: string, now = SAMPLE_NOW) {
  const found = sampleBrandCampaigns.find((c) => c.campaign.id === id);
  if (!found) return null;
  const c = found.campaign;
  const clips = reviewClips(now).filter((r) => r.campaignId === id);
  const pending = clips.filter((r) => r.status === "pending");
  const pastMinimum = pending.filter((r) => r.views >= r.minimumViews);
  const underMinimum = pending.length - pastMinimum.length;

  const terms = c.rates.tiktok;
  const waitingCents = terms ? pastMinimum.reduce((s, r) => s + estimateClipEarnings(r.views, terms), 0) : 0;
  const spent = c.spentCents;
  const paidOutCents = Math.round(spent * 0.67);
  const owedCents = spent - paidOutCents;
  const leftCents = Math.max(0, c.budgetCents - spent - waitingCents);

  // Who joined: one row per creator, from their clips here (the engine reads joins and the ledger).
  const byHandle = new Map<string, CampaignCreator>();
  for (const r of clips) {
    const row = byHandle.get(r.handle) ?? { handle: r.handle, name: r.creatorName, clips: 0, views: 0, earnedCents: 0 };
    row.clips += 1;
    row.views += r.views;
    if (r.status !== "rejected" && terms) row.earnedCents += estimateClipEarnings(r.views, terms);
    if (!row.bestClip || r.views > row.bestClip.views) row.bestClip = { title: r.title, coverHue: r.coverHue, views: r.views, status: r.status };
    byHandle.set(r.handle, row);
  }

  return {
    item: found,
    clips,
    waitingCount: pending.length,
    pastMinimumCount: pastMinimum.length,
    underMinimumCount: underMinimum,
    creators: [...byHandle.values()].sort((a, b) => b.earnedCents - a.earnedCents),
    creatorCount: Math.max(c.creators, byHandle.size),
    money: { budgetCents: c.budgetCents, paidOutCents, owedCents, waitingCents, leftCents },
    pastMinimumIds: pastMinimum.map((r) => r.id),
    // SAMPLE: sample campaigns don't carry these yet; the wizard's fields do (tags, links).
    tags: ["@studionine", "#founderspodcast"],
    materials: [
      { url: "https://drive.google.com/drive/folders/studio-nine-season-4", label: "" },
      { url: "https://www.notion.so/studionine/Clipping-brief", label: "" },
      { url: "https://studionine.fm/press", label: "Press kit" },
    ],
  };
}
export type BrandCampaignPageData = NonNullable<ReturnType<typeof brandCampaignPage>>;

/** The proof creators see on a campaign page. For a brand campaign, "Top clippers" is the same
 *  three people, in the same order, as the brand's podium on its Creators tab. */
export function campaignProof(c: Campaign): CampaignProof {
  const proof = getSampleProof(c);
  const page = brandCampaignPage(c.id);
  if (!page) return proof;
  const top = page.creators.filter((p) => p.earnedCents > 0 || p.views > 0).slice(0, 3);
  if (top.length === 0) return proof;
  return { ...proof, topClippers: top.map((p) => ({ id: p.handle, name: p.name, earnedCents: p.earnedCents })) };
}

/** Billing (D4.6, PRODUCT.md 2026-12-08): only money that left a campaign. Credit from refunds
 *  of ended campaigns, withdrawals back to the bank the brand paid from. SAMPLE until E1/E2. */
export type BillingEntry = {
  id: string;
  kind: "refund" | "used" | "withdrawal";
  title: string;
  at: string; // ISO date
  amountCents: number; // + money in, − money out
  status: "pending" | "credited" | "done" | "on_its_way" | "sent";
};

export const sampleBilling = {
  bank: "GTBank ••••4821", // the account the brand paid from: refunds only ever go back here
  entries: [
    { id: "b2", kind: "withdrawal", title: "Withdrawal to GTBank ••••4821", at: "2026-11-06", amountCents: -15000, status: "sent" },
    { id: "b1", kind: "refund", title: "Refund from Clip the Founders Podcast, season 2", at: "2026-11-02", amountCents: 46240, status: "credited" },
  ] satisfies BillingEntry[],
};
