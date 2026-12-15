// Creator Analytics (/c/analytics): one creator's own clips over time. Pure, so the page and tests
// share it. SAMPLE: each clip's totals (views, earnings) are spread over its days in a fixed way, so
// Analytics always adds up to Submissions and Earnings; the engine (E4) stores real daily reads.

import type { SeriesPoint } from "@/lib/brand-analytics";
import type { ClipStatus } from "@/lib/clip-status";
import { dayKey, eachDay, type RangePreset, resolveRange } from "@/lib/date-range";
import type { Platform } from "@/lib/sample-data";

/** What the page needs from each clip (the creator's Clip, without the rest). */
export type CreatorClipInput = {
  id: string;
  campaignId: string;
  platform: Platform;
  title: string;
  coverHue: number;
  postedAt: Date;
  submittedAt: Date;
  status: ClipStatus;
  views: number;
  earnedCents: number;
};

/** Brand said yes: the clip's money counts. In review and rejected don't. */
export const isApproved = (s: ClipStatus) => s !== "in_review" && s !== "rejected";

/** A small, stable number from an id (same clip, same curve, every time). */
function seed(id: string) {
  let h = 2166136261;
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h >>> 0) / 4294967295;
}

/** Splits a whole total over weights so the parts add up exactly (largest remainder). */
function spread(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  const raw = weights.map((w) => (total * w) / sum);
  const out = raw.map(Math.floor);
  let left = total - out.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => [r - Math.floor(r), i] as const).sort((a, b) => b[0] - a[0]);
  for (let k = 0; left > 0 && k < order.length; k++, left--) out[order[k][1]] += 1;
  return out;
}

export type CreatorClipDay = { day: string; views: number; likes: number; comments: number; shares: number; earnedCents: number };

/**
 * One clip's days, from the day it was posted to today: most views in the first days, then a long
 * tail. Likes, comments and shares are steady shares of views (each clip its own rate).
 */
export function clipDays(clip: CreatorClipInput, today: string): CreatorClipDay[] {
  const days = eachDay(dayKey(clip.postedAt), today);
  if (days.length === 0) return [];
  const s = seed(clip.id);
  const weights = days.map((_, i) => Math.exp(-i / (2 + s * 4)) + 0.04);
  const views = spread(clip.views, weights);
  const earned = spread(clip.earnedCents, views.map((v) => v || 0.0001));
  const likeRate = 0.035 + s * 0.04;
  const commentRate = 0.002 + s * 0.004;
  const shareRate = 0.003 + s * 0.006;
  return days.map((day, i) => ({
    day,
    views: views[i],
    likes: Math.round(views[i] * likeRate),
    comments: Math.round(views[i] * commentRate),
    shares: Math.round(views[i] * shareRate),
    earnedCents: earned[i],
  }));
}

export type CreatorFilters = { range: RangePreset; from: string | null; to: string | null; platforms: Platform[] | null };

/**
 * The page for one range: the four numbers (Views, Earned, Clips sent, Approved), a daily series
 * (spentCents holds the creator's earnings, so the brand chart helpers work unchanged) and the
 * clips ranked by views in range.
 */
export function creatorAnalytics(clips: CreatorClipInput[], f: CreatorFilters, today: string) {
  const platformsUsed = [...new Set(clips.map((c) => c.platform))];
  const scoped = clips.filter((c) => f.platforms === null || f.platforms.length === 0 || f.platforms.includes(c.platform));
  const range = resolveRange(f.range, today, { from: f.from, to: f.to });
  const firstDay = scoped.reduce((d, c) => (dayKey(c.postedAt) < d ? dayKey(c.postedAt) : d), today);
  const from = range.from ?? firstDay;
  const to = range.to;
  const series = new Map(eachDay(from, to).map((day): [string, SeriesPoint] => [day, { day, views: 0, likes: 0, comments: 0, shares: 0, spentCents: 0, posts: 0 }]));

  let views = 0;
  let earnedCents = 0;
  let sent = 0;
  let approved = 0;
  const ranked: { clip: CreatorClipInput; views: number; earnedCents: number }[] = [];
  for (const c of scoped) {
    const sentDay = dayKey(c.submittedAt);
    if (sentDay >= from && sentDay <= to) {
      sent += 1;
      if (isApproved(c.status)) approved += 1;
      const p = series.get(sentDay);
      if (p) p.posts += 1;
    }
    if (c.status === "rejected") continue;
    let cViews = 0;
    let cEarned = 0;
    for (const d of clipDays(c, today)) {
      if (d.day < from || d.day > to) continue;
      const p = series.get(d.day)!;
      p.views += d.views;
      p.likes += d.likes;
      p.comments += d.comments;
      p.shares += d.shares;
      cViews += d.views;
      if (isApproved(c.status)) {
        p.spentCents += d.earnedCents;
        cEarned += d.earnedCents;
      }
    }
    views += cViews;
    earnedCents += cEarned;
    if (cViews > 0) ranked.push({ clip: c, views: cViews, earnedCents: cEarned });
  }

  return {
    today,
    range: { from, to, days: eachDay(from, to).length, allTime: range.from === null },
    platformsUsed,
    summary: { views, earnedCents, sent, approved },
    series: [...series.values()],
    clips: ranked.sort((a, b) => b.views - a.views).map((r) => ({ ...r.clip, rangeViews: r.views, rangeEarnedCents: r.earnedCents })),
    hasClips: clips.length > 0,
  };
}
export type CreatorAnalyticsData = ReturnType<typeof creatorAnalytics>;

