// Everything /b/analytics shows for one set of filters, built on the server from the shared numbers
// (brand-analytics.ts). Pure: it takes the brand's clips and campaigns, so sample data now and the
// engine (E4) later feed the same function.

import { type AnalyticsCampaign, type AnalyticsClip, analyticsSummary, budgetPace, type MoneyMode, type SeriesPoint } from "@/lib/brand-analytics";
import { type CompareMode, comparisonRange, dayKey, daysBetween, isDay, type RangePreset, resolveRange } from "@/lib/date-range";
import type { Platform } from "@/lib/sample-data";

export type AnalyticsCampaignOption = { id: string; title: string; status: "live" | "paused" | "ended"; budgetCents: number; spentCents: number; leftCents: number };

export type AnalyticsInput = {
  clips: AnalyticsClip[];
  campaigns: (AnalyticsCampaign & { status: AnalyticsCampaignOption["status"]; spentCents: number; leftCents: number })[];
  today: string;
  now: Date;
  /** Waiting clips past their 72-hour review deadline, per campaign. */
  overdueByCampaign: Record<string, number>;
  filters: {
    campaign: string;
    paid: MoneyMode;
    platforms: Platform[] | null;
    range: RangePreset;
    from: string | null;
    to: string | null;
    compare: CompareMode;
  };
};

const pick = (s: ReturnType<typeof analyticsSummary>) => ({
  views: s.views,
  spentCents: s.spentCents,
  ecpmCents: s.ecpmCents,
  cpmCents: s.cpmCents,
  submissions: s.submissions.total,
  engagementRate: s.engagementRate,
  costPerEngagementCents: s.costPerEngagementCents,
  hitRate: s.hitRate,
  viewsPerApprovedClip: s.viewsPerApprovedClip,
  approvedClips: s.approvedClips,
  likes: s.likes,
  comments: s.comments,
  shares: s.shares,
});
export type ComparableNumbers = ReturnType<typeof pick>;

export function analyticsPageData(input: AnalyticsInput) {
  const { clips, today, filters: f } = input;
  // Drafts and campaigns waiting for payment have nothing to show; live first, then ended.
  const options: AnalyticsCampaignOption[] = input.campaigns
    .filter((c) => c.status === "live" || c.status === "paused" || c.status === "ended")
    .sort((a, b) => Number(a.status === "ended") - Number(b.status === "ended"))
    .map((c) => ({ id: c.id, title: c.title, status: c.status, budgetCents: c.budgetCents, spentCents: c.spentCents, leftCents: c.leftCents }));
  // An unknown campaign, or another brand's, falls back to all campaigns.
  const campaignId = options.some((o) => o.id === f.campaign) ? f.campaign : null;
  const platformsUsed = [...new Set(clips.map((c) => c.platform))] as Platform[];
  const platforms = f.platforms?.length ? f.platforms.filter((p) => platformsUsed.includes(p)) : null;

  const range = resolveRange(f.range, today, { from: f.from, to: f.to });
  const filter = { campaignId, mode: f.paid, platforms: platforms?.length ? platforms : null, from: range.from, to: range.to };
  const summary = analyticsSummary(clips, input.campaigns, filter);
  const length = daysBetween(summary.from, summary.to) + 1;

  const before = comparisonRange(range, f.range === "all" ? "off" : f.compare);
  const previous = before ? analyticsSummary(clips, input.campaigns, { ...filter, from: before.from, to: before.to }) : null;
  // Nothing in the earlier period (e.g. last year, before launch): say so instead of showing arrows.
  const previousHasData = previous !== null && previous.series.some((p) => p.views > 0 || p.spentCents > 0);

  // Budget pace: live campaigns in scope, last 7 days, whatever the range and filters.
  const liveInScope = options.filter((o) => (o.status === "live" || o.status === "paused") && (campaignId === null || o.id === campaignId));
  const pace = liveInScope.length
    ? budgetPace(clips, liveInScope.map((o) => o.id), liveInScope.reduce((s, o) => s + o.leftCents, 0), today)
    : null;

  // Top creators: the clips shown, by creator.
  const byCreator = new Map<string, { handle: string; name: string; clips: number; views: number; spentCents: number; engagements: number; totalViews: number; campaignIds: Set<string>; lastPostedDay: string }>();
  for (const c of summary.clips) {
    const row = byCreator.get(c.handle) ?? { handle: c.handle, name: c.creatorName, clips: 0, views: 0, spentCents: 0, engagements: 0, totalViews: 0, campaignIds: new Set<string>(), lastPostedDay: c.postedDay };
    row.clips += 1;
    row.campaignIds.add(c.campaignId);
    if (c.postedDay > row.lastPostedDay) row.lastPostedDay = c.postedDay;
    row.views += c.views;
    row.spentCents += c.spentCents;
    row.engagements += c.engagements;
    row.totalViews += c.totalViews;
    byCreator.set(c.handle, row);
  }
  const creators = [...byCreator.values()]
    .sort((a, b) => b.views - a.views)
    .map(({ campaignIds, ...r }) => ({
      ...r,
      campaigns: campaignIds.size,
      viewsPerClip: Math.round(r.views / r.clips),
      ecpmCents: r.views > 0 ? Math.round((r.spentCents * 1000) / r.views) : null,
      engagementRate: r.totalViews > 0 ? r.engagements / r.totalViews : null,
    }));

  // Per campaign: the Views and Posts split, and the By campaign table (all campaigns only).
  const perCampaign = options.map((o) => {
    const s = analyticsSummary(clips, input.campaigns, { ...filter, campaignId: o.id });
    return {
      id: o.id,
      title: o.title,
      status: o.status,
      views: s.views,
      posts: s.series.reduce((t, p) => t + p.posts, 0),
      spentCents: s.spentCents,
      ecpmCents: s.ecpmCents,
      engagementRate: s.engagementRate,
      clips: s.approvedClips,
      // Budget used = spent + waiting, out of the budget.
      budgetUsed: o.budgetCents > 0 ? Math.min(1, (o.budgetCents - o.leftCents) / o.budgetCents) : null,
    };
  });
  const inScope = campaignId === null ? perCampaign : perCampaign.filter((c) => c.id === campaignId);

  // Clip results: how fast the brand decided, for clips decided in the range.
  const decided = clips.filter((c) => c.decidedAt && (campaignId === null || c.campaignId === campaignId) && (filter.platforms === null || filter.platforms.includes(c.platform)) && (() => { const d = dayKey(c.decidedAt!); return d >= summary.from && d <= summary.to; })());
  const avgDecideHours = decided.length ? Math.round(decided.reduce((t, c) => t + (c.decidedAt!.getTime() - c.submittedAt.getTime()), 0) / decided.length / 3_600_000) : null;
  const approvedCount = decided.filter((c) => c.outcome === "approved").length;

  const lastRead = clips.filter((c) => campaignId === null || c.campaignId === campaignId).reduce((t, c) => Math.max(t, c.lastReadAt.getTime()), 0);
  const overdue = campaignId === null ? Object.values(input.overdueByCampaign).reduce((a, b) => a + b, 0) : (input.overdueByCampaign[campaignId] ?? 0);

  return {
    today,
    filters: { ...f, campaign: campaignId ?? "all", from: isDay(f.from) ? f.from : null, to: isDay(f.to) ? f.to : null },
    range: { from: summary.from, to: summary.to, days: length, allTime: range.from === null },
    compare: before && previousHasData ? { from: before.from, to: before.to } : null,
    compareNote: before && !previousHasData ? "Nothing to compare yet" : null,
    campaigns: options,
    platformsUsed,
    summary: {
      ...pick(summary),
      paidViews: summary.paidViews,
      freeViews: summary.freeViews,
      totalViews: summary.totalViews,
      likes: summary.likes,
      comments: summary.comments,
      shares: summary.shares,
      engagements: summary.engagements,
      spentBeforeFeeCents: summary.spentBeforeFeeCents,
      ecpmBeforeFeeCents: summary.ecpmBeforeFeeCents,
      waitingCents: summary.waitingCents,
      submissionsSplit: summary.submissions,
    },
    previous: previous && previousHasData ? pick(previous) : null,
    series: summary.series,
    compareSeries: previous && previousHasData ? (previous.series as SeriesPoint[]) : null,
    pace,
    overdue,
    creators,
    videos: summary.clips,
    split: inScope.filter((c) => c.views > 0 || c.posts > 0).map((c) => ({ id: c.id, title: c.title, views: c.views, posts: c.posts })),
    byCampaign: campaignId === null ? perCampaign : null,
    results: { decided: decided.length, approvalRate: decided.length ? approvedCount / decided.length : null, avgDecideHours },
    lastReadAt: lastRead ? new Date(lastRead).toISOString() : null,
    now: input.now.toISOString(),
  };
}
export type AnalyticsPageData = ReturnType<typeof analyticsPageData>;

/**
 * Clips sent but none approved yet, and the page counts only paid views: every number would be
 * zero, so the page says how many are waiting instead. Returns that count, or 0 when it doesn't apply.
 */
export function waitingOnly(
  summary: { views: number; submissionsSplit: { approved: number; waiting: number } },
  paid: "paid" | "pending",
): number {
  if (paid !== "paid" || summary.views > 0 || summary.submissionsSplit.approved > 0) return 0;
  return summary.submissionsSplit.waiting;
}
