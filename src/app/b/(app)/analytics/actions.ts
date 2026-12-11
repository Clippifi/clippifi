"use server";

import { brandCostCents, engagementRate } from "@/lib/brand-math";
import { requireSession } from "@/server/session";
import { sampleAnalyticsClips } from "@/lib/sample-brand";

/**
 * One clip's day-by-day numbers for its detail panel, loaded when the brand opens it (never shipped
 * with the page). SAMPLE: the brand's own clips; with the engine, checked against the brand's campaigns.
 */
export async function getClipDetail(id: string) {
  await requireSession();
  const clip = sampleAnalyticsClips.find((c) => c.id === id);
  if (!clip) return null;
  const totals = clip.days.reduce(
    (t, d) => ({ views: t.views + d.views, totalViews: t.totalViews + d.totalViews, likes: t.likes + d.likes, comments: t.comments + d.comments, shares: t.shares + d.shares, earnedCents: t.earnedCents + d.earnedCents }),
    { views: 0, totalViews: 0, likes: 0, comments: 0, shares: 0, earnedCents: 0 },
  );
  return {
    id: clip.id,
    title: clip.title,
    creatorName: clip.creatorName,
    handle: clip.handle,
    coverHue: clip.coverHue,
    outcome: clip.outcome,
    removed: clip.removed,
    submittedDay: clip.submittedDay,
    lastReadAt: clip.lastReadAt.toISOString(),
    countedViews: totals.views,
    totalViews: totals.totalViews,
    likes: totals.likes,
    comments: totals.comments,
    shares: totals.shares,
    spentCents: brandCostCents(totals.earnedCents),
    engagementRate: engagementRate(totals.likes + totals.comments + totals.shares, totals.totalViews),
    days: clip.days.map((d) => ({ day: d.day, views: d.views })),
    tiktokUrl: `https://www.tiktok.com/@${clip.handle}`,
  };
}
export type ClipDetail = NonNullable<Awaited<ReturnType<typeof getClipDetail>>>;
