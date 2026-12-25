// SAMPLE: the brand side's data until the engine exists (E1–E6). One brand per account in v1.
// Studio Nine's live campaign is the same one creators see on Discover, so both sides agree.

import { type AnalyticsCampaign, type AnalyticsClip, analyticsSummary, budgetPace, type ClipOutcome, type ClipRead, daysFromReads } from "@/lib/brand-analytics";
import { brandCostCents, savedShare, runsOutFirst } from "@/lib/brand-math";
import { estimateClipEarnings } from "@/lib/campaign-math";
import type { AnalyticsInput } from "@/lib/analytics-data";
import { comparisonRange, dayKey, resolveRange } from "@/lib/date-range";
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

// ── Per-clip records (Analytics, Home) ────────────────────────────────────────────────
// SAMPLE: every clip the brand's campaigns got, one id each, with its day-by-day numbers made the way
// the engine will make them (reads every 6 hours → daysFromReads, E4). The named clips are the same ones
// the Review page shows; the rest fill each campaign up to its totals (views and earnings to the cent).

const READ_EVERY_HOURS = 6;

/** How fast a clip's views come: most in the first few days after posting, then a long, slow tail. */
const VIEWS_HALF_LIFE_HOURS = 30;
const grown = (hours: number) => 1 - 0.5 ** (hours / VIEWS_HALF_LIFE_HOURS);

/**
 * Running totals read every 6 hours from `from` to `to`. A normal clip grows like real TikTok clips
 * (fast at first, then slowing); a "views_spike" clip sits flat, then jumps (the shape bought views
 * make). The last read lands exactly on the clip's totals.
 */
function sampleReads(final: { views: number; likes: number; comments: number; shares: number }, from: Date, to: Date, spike = false): ClipRead[] {
  const steps = Math.max(1, Math.round((to.getTime() - from.getTime()) / (READ_EVERY_HOURS * HOUR)));
  const lifeHours = steps * READ_EVERY_HOURS;
  return Array.from({ length: steps }, (_, i) => {
    const t = (i + 1) / steps;
    const share = spike ? (t < 0.8 ? 0.06 * t : 0.05 + 0.95 * ((t - 0.8) / 0.2)) : grown(t * lifeHours) / grown(lifeHours);
    const at = i === steps - 1 ? to : new Date(from.getTime() + (i + 1) * READ_EVERY_HOURS * HOUR);
    return { at, views: Math.round(final.views * share), likes: Math.round(final.likes * share), comments: Math.round(final.comments * share), shares: Math.round(final.shares * share) };
  });
}

type ClipSeed = {
  id: string;
  campaign: Campaign;
  creatorName: string;
  handle: string;
  title: string;
  coverHue: number;
  submittedAt: Date;
  decidedAt: Date | null;
  outcome: ClipOutcome;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  /** When reads stop: now, or when the campaign ended or the post disappeared. */
  readUntil: Date;
  removed?: boolean;
  spike?: boolean;
};

function toClip(s: ClipSeed): AnalyticsClip {
  const reads = sampleReads(s, s.submittedAt, s.readUntil, s.spike);
  return {
    id: s.id,
    campaignId: s.campaign.id,
    platform: "tiktok",
    creatorName: s.creatorName,
    handle: s.handle,
    title: s.title,
    coverHue: s.coverHue,
    submittedAt: s.submittedAt,
    submittedDay: dayKey(s.submittedAt),
    decidedAt: s.decidedAt,
    outcome: s.outcome,
    removed: s.removed ?? false,
    lastReadAt: reads.at(-1)!.at,
    days: daysFromReads(reads, { submittedAt: s.submittedAt, rejectedAt: s.outcome === "rejected" ? s.decidedAt : null, terms: s.campaign.rates.tiktok! }),
  };
}

const FILLER_CREATORS = [
  ["Amaka Obi", "amaka.obi"], ["Seyi Danjuma", "seyidanj"], ["Musa Garba", "musaclips"], ["Efe Ighalo", "efe.ig"],
  ["Zainab Yusuf", "zainab.y"], ["Femi Ojo", "femiojo"], ["Halima Bala", "halimab"], ["Uche Nnaji", "uche.edits"],
] as const;
const FILLER_TITLES = [
  "The pitch that got a yes in 4 minutes", "Hiring your first ten people", "Why we turned off ads", "Cash is a feeling",
  "The day payroll almost bounced", "Founders and sleep", "What a board actually does", "Pricing is a story",
  "Raising in a down market", "The meeting I'd cancel", "Firing a friend", "Building in Lagos",
];

/**
 * Approved clips that make a campaign's totals add up: some hit the per-clip cap (their extra views are
 * free), the rest earn under it. Views and earnings come out exact.
 */
function fillerClips(campaign: Campaign, views: number, earnedCents: number, submitFrom: Date, submitTo: Date, readUntil: Date, idPrefix: string): ClipSeed[] {
  const terms = campaign.rates.tiktok!;
  const capped = Math.max(1, Math.floor(earnedCents / terms.maxPerClipCents / 5));
  const chunk = Math.round(terms.maxPerClipCents * 0.9);
  const earnings: number[] = [];
  let left = earnedCents - capped * terms.maxPerClipCents;
  while (left > 0) {
    const e = left - chunk < 1_000 ? left : chunk;
    earnings.push(e);
    left -= e;
  }
  const uncappedViews = earnings.map((e) => Math.ceil((e * 1000) / terms.rateCents));
  const cappedTotal = views - uncappedViews.reduce((a, b) => a + b, 0);
  const each = Math.floor(cappedTotal / capped);
  const cappedViews = Array.from({ length: capped }, (_, i) => (i === capped - 1 ? cappedTotal - each * (capped - 1) : each));
  const all = [...cappedViews, ...uncappedViews];
  const span = submitTo.getTime() - submitFrom.getTime();
  return all.map((v, i) => {
    const [name, handle] = FILLER_CREATORS[i % FILLER_CREATORS.length];
    const submittedAt = new Date(submitFrom.getTime() + Math.round((span * i) / Math.max(1, all.length - 1)));
    const likeShare = 0.03 + ((i * 7) % 6) / 100;
    return {
      id: `${idPrefix}${i + 1}`,
      campaign,
      creatorName: name,
      handle,
      title: FILLER_TITLES[i % FILLER_TITLES.length],
      coverHue: (i * 47) % 360,
      submittedAt,
      decidedAt: new Date(submittedAt.getTime() + 20 * HOUR),
      outcome: "approved" as const,
      views: v,
      likes: Math.round(v * likeShare),
      comments: Math.round(v * 0.005),
      shares: Math.round(v * 0.003),
      readUntil,
    };
  });
}

const namedSeeds: ClipSeed[] = [
  ...samplePendingReviews.map((r) => ({
    id: r.id,
    campaign: live,
    creatorName: r.creatorName,
    handle: r.handle,
    title: r.title,
    coverHue: r.coverHue,
    submittedAt: r.submittedAt,
    decidedAt: null,
    outcome: "waiting" as const,
    views: r.views,
    likes: r.likes,
    comments: r.comments,
    shares: r.shares,
    readUntil: r.postStatus === "missing" ? hoursAgo(6) : SAMPLE_NOW,
    removed: r.postStatus === "missing",
    spike: r.warning === "views_spike",
  })),
  ...sampleReviewHistory.map((h) => ({
    id: h.id,
    campaign: live,
    creatorName: h.creatorName,
    handle: h.handle,
    title: h.title,
    coverHue: h.coverHue,
    submittedAt: new Date(h.decidedAt.getTime() - 20 * HOUR),
    decidedAt: h.decidedAt,
    outcome: h.decision,
    views: h.views,
    likes: Math.round(h.views * 0.06),
    comments: Math.round(h.views * 0.004),
    shares: Math.round(h.views * 0.002),
    readUntil: SAMPLE_NOW,
  })),
  {
    id: "t4",
    campaign: ended,
    creatorName: "Tobi Adeyemi",
    handle: "tobi.adeyemi",
    title: "Founders, stop pitching like this",
    coverHue: 320,
    submittedAt: hoursAgo(55 * 24),
    decidedAt: hoursAgo(54 * 24),
    outcome: "approved",
    views: 240_000,
    likes: 15_600,
    comments: 1_100,
    shares: 640,
    readUntil: hoursAgo(40 * 24),
  },
];

/** Live and ended campaigns' totals (season 4 over its last 26 days, season 3 ending 40 days ago). */
const CAMPAIGN_TOTALS = [
  { campaign: live, views: 1_100_000, submitFrom: hoursAgo(26 * 24), submitTo: hoursAgo(24), readUntil: SAMPLE_NOW, prefix: "s4-" },
  { campaign: ended, views: 1_930_000, submitFrom: hoursAgo(70 * 24), submitTo: hoursAgo(45 * 24), readUntil: hoursAgo(40 * 24), prefix: "s3-" },
];

const fillerSeeds = CAMPAIGN_TOTALS.flatMap((t) => {
  const named = namedSeeds.filter((s) => s.campaign.id === t.campaign.id && s.outcome === "approved");
  const terms = t.campaign.rates.tiktok!;
  const namedViews = named.reduce((s, c) => s + c.views, 0);
  const namedEarned = named.reduce((s, c) => s + estimateClipEarnings(c.views, terms), 0);
  return fillerClips(t.campaign, t.views - namedViews, t.campaign.spentCents - namedEarned, t.submitFrom, t.submitTo, t.readUntil, t.prefix);
});

/** Every clip of the brand's campaigns, each with its daily numbers. */
export const sampleAnalyticsClips: AnalyticsClip[] = [...namedSeeds, ...fillerSeeds].map(toClip);

/** The brand's campaigns as Analytics needs them. */
export const sampleAnalyticsCampaigns: AnalyticsCampaign[] = sampleBrandCampaigns.map(({ campaign: c }) => ({ id: c.id, title: c.title, budgetCents: c.budgetCents, rates: c.rates }));

/** The performance summary for a range: every number brand Home shows for it (approved clips only). */
export function brandPerformance(range: PerformanceRange, now = SAMPLE_NOW) {
  const r = resolveRange(range, dayKey(now));
  return homeNumbers(r.from, r.to);
}
export type BrandPerformance = ReturnType<typeof brandPerformance>;

function homeNumbers(from: string | null, to: string) {
  const s = analyticsSummary(sampleAnalyticsClips, sampleAnalyticsCampaigns, { campaignId: null, mode: "paid", platforms: null, from, to });
  return {
    series: s.series.map((p) => ({ day: p.day, views: p.views, spentCents: p.spentCents })),
    views: s.views,
    spentCents: s.spentCents,
    costPer1kCents: s.ecpmCents,
    listPer1kCents: s.listPer1kCents,
    saved: savedShare(s.spentCents, s.listCents),
    freeViews: s.freeViews,
    topClips: s.clips.slice(0, 4).map((c) => ({ id: c.id, campaignId: c.campaignId, creatorName: c.creatorName, title: c.title, coverHue: c.coverHue, views: c.views, costPer1kCents: c.ecpmCents })),
    overperformer: overperformer(from, to),
    topClippers: topClippers(s.clips),
  };
}

/** The campaign that got the most views past what it paid for (free views) in the range, if any. */
function overperformer(from: string | null, to: string) {
  const per = sampleAnalyticsCampaigns.map((c) => {
    const x = analyticsSummary(sampleAnalyticsClips, sampleAnalyticsCampaigns, { campaignId: c.id, mode: "paid", platforms: null, from, to });
    return { id: c.id, title: c.title, views: x.views, freeViews: x.freeViews, spentCents: x.spentCents };
  });
  return per.filter((c) => c.freeViews > 0).sort((a, b) => b.freeViews - a.freeViews)[0] ?? null;
}

/** Creators ranked by the views their approved clips brought in the range. */
function topClippers(clips: { creatorName: string; views: number }[]) {
  const by = new Map<string, { name: string; views: number; clips: number }>();
  for (const c of clips) {
    const row = by.get(c.creatorName) ?? { name: c.creatorName, views: 0, clips: 0 };
    row.views += c.views;
    row.clips += 1;
    by.set(c.creatorName, row);
  }
  return [...by.values()].filter((r) => r.views > 0).sort((a, b) => b.views - a.views).slice(0, 5);
}

/** The same numbers for the period just before the range (no "before" for all time). */
export function previousPerformance(range: PerformanceRange, now = SAMPLE_NOW) {
  const before = comparisonRange(resolveRange(range, dayKey(now)), "previous");
  if (!before) return null;
  const p = homeNumbers(before.from, before.to);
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
 * Budgets right now, per running campaign (live or paused, the one running out soonest first) and in
 * total: paid out, owed to creators (approved, not yet paid out), held for clips waiting for review,
 * and left, plus how long what's left lasts at this week's pace. `next` is what to show with nothing
 * running: a payment on its way, else a draft, else nothing.
 */
export function liveBudgets(now = SAMPLE_NOW, all = sampleBrandCampaigns, clips = sampleAnalyticsClips) {
  const today = dayKey(now);
  const lives = all.filter((c) => c.status === "live" || c.status === "paused");
  const campaigns = runsOutFirst(
    lives.map(({ campaign: c, status }) => {
      const waitingCents = samplePendingReviews
        .filter((r) => r.campaignId === c.id)
        .reduce((s, r) => s + estimateClipEarnings(r.views, c.rates.tiktok!), 0);
      const leftCents = Math.max(0, c.budgetCents - c.spentCents - waitingCents);
      return { id: c.id, title: c.title, paused: status === "paused", budgetCents: c.budgetCents, spentCents: c.spentCents, waitingCents, leftCents, runwayDays: budgetPace(clips, [c.id], leftCents, today).runwayDays };
    }),
  );
  const sum = (key: "budgetCents" | "spentCents" | "waitingCents" | "leftCents") => campaigns.reduce((s, c) => s + c[key], 0);
  const paidOutCents = Math.round(sum("spentCents") * 0.67); // SAMPLE: two-thirds already settled and paid
  return {
    campaigns,
    budgetCents: sum("budgetCents"),
    paidOutCents,
    owedCents: sum("spentCents") - paidOutCents,
    waitingCents: sum("waitingCents"),
    leftCents: sum("leftCents"),
    runwayDays: budgetPace(clips, lives.map((c) => c.campaign.id), sum("leftCents"), today).runwayDays,
    next: all.find((c) => c.status === "awaiting_payment") ?? all.find((c) => c.status === "draft") ?? null,
  };
}
export type LiveBudgets = ReturnType<typeof liveBudgets>;

/** SAMPLE: /b?sample=… shows brand Home's Budget in its other states until real campaigns exist (E2). */
export const HOME_SAMPLES = ["two", "paused", "payment", "draft", "none"] as const;
export type HomeSample = (typeof HOME_SAMPLES)[number];
export function homeSample(kind: HomeSample | null): { campaigns: BrandCampaign[]; clips: typeof sampleAnalyticsClips } {
  const clips = sampleAnalyticsClips;
  const only = (...status: BrandCampaignStatus[]) => sampleBrandCampaigns.filter((c) => status.includes(c.status));
  if (kind === "two") {
    // Season 5 running too, nearly spent, on some of season 4's clips.
    const second: BrandCampaign = { campaign: { ...draft, budgetCents: 100_000, spentCents: 88_000, creators: 14 }, status: "live", clips: 31, views: 586_000 };
    return {
      campaigns: [...sampleBrandCampaigns.filter((c) => c.campaign.id !== draft.id), second],
      clips: [...clips, ...clips.filter((c, i) => c.campaignId === live.id && i % 4 === 0).map((c) => ({ ...c, id: `${c.id}-s5`, campaignId: draft.id }))],
    };
  }
  if (kind === "paused") return { campaigns: sampleBrandCampaigns.map((c) => (c.status === "live" ? { ...c, status: "paused" as const } : c)), clips };
  if (kind === "payment") return { campaigns: only("awaiting_payment", "draft", "ended"), clips };
  if (kind === "draft") return { campaigns: only("draft", "ended"), clips };
  if (kind === "none") return { campaigns: only("ended"), clips };
  return { campaigns: sampleBrandCampaigns, clips };
}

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

/** SAMPLE: the inputs /b/analytics needs, from the records above (the engine supplies the same shape). */
export function sampleAnalyticsInput(filters: AnalyticsInput["filters"], now = SAMPLE_NOW): AnalyticsInput {
  const waitingByCampaign = (id: string) =>
    samplePendingReviews.filter((r) => r.campaignId === id).reduce((s, r) => s + estimateClipEarnings(r.views, sampleBrandCampaigns.find((b) => b.campaign.id === id)!.campaign.rates.tiktok!), 0);
  const overdueByCampaign: Record<string, number> = {};
  for (const r of samplePendingReviews) {
    const due = reviewDueAt(r);
    if (due && due.getTime() <= now.getTime()) overdueByCampaign[r.campaignId] = (overdueByCampaign[r.campaignId] ?? 0) + 1;
  }
  return {
    clips: sampleAnalyticsClips,
    campaigns: sampleBrandCampaigns
      .filter((b) => b.status === "live" || b.status === "paused" || b.status === "ended")
      .map(({ campaign: c, status }) => ({
        id: c.id,
        title: c.title,
        budgetCents: c.budgetCents,
        rates: c.rates,
        status: status as "live" | "paused" | "ended",
        spentCents: c.spentCents,
        leftCents: status === "ended" ? 0 : Math.max(0, c.budgetCents - c.spentCents - waitingByCampaign(c.id)),
      })),
    today: dayKey(now),
    now,
    overdueByCampaign,
    filters,
  };
}
