// The full lists behind Analytics' top-5s: All clips (/b/analytics/clips) and All creators
// (/b/analytics/creators, also the campaign page's Creators tab). Search, sort and pages are pure
// here so the screens and tests share them. SAMPLE: done in the browser; the engine pages on the server.

import type { AnalyticsPageData } from "@/lib/analytics-data";

export const PAGE_SIZE = 25;
/** Engagement says little on a few hundred views: under this, a clip or creator ranks last for it. */
export const ENGAGEMENT_FLOOR = 1_000;

export type ClipRow = AnalyticsPageData["videos"][number];
/** One creator's numbers. Engagement is null where it isn't known (the campaign page). */
export type CreatorRow = {
  handle: string;
  name: string;
  image?: string | null;
  clips: number;
  views: number;
  viewsPerClip: number;
  spentCents: number;
  ecpmCents: number | null;
  engagementRate: number | null;
  totalViews?: number;
  /** How many of the brand's campaigns they have clips in (the Creators page). */
  campaigns?: number;
  /** The last day they posted a clip here (YYYY-MM-DD). */
  lastPostedDay?: string;
  blocked?: boolean;
};

export const CLIP_SORTS = ["views", "engagement", "cheapest", "spend", "newest"] as const;
export type ClipSort = (typeof CLIP_SORTS)[number];
export const CLIP_SORT_LABEL: Record<ClipSort, string> = {
  views: "Most views",
  engagement: "Best engagement",
  cheapest: "Cheapest views",
  spend: "Most spend",
  newest: "Newest",
};

export const CREATOR_SORTS = ["views", "clips", "per-clip", "cheapest", "engagement"] as const;
export type CreatorSort = (typeof CREATOR_SORTS)[number];
export const CREATOR_SORT_LABEL: Record<CreatorSort, string> = {
  views: "Most views",
  clips: "Most clips",
  "per-clip": "Views per clip",
  cheapest: "Cheapest views",
  engagement: "Best engagement",
};

/** Search: every word must appear in one of the fields (case ignored, a leading @ ignored). */
export function matches(query: string, fields: (string | null | undefined)[]): boolean {
  const words = query.trim().toLowerCase().replace(/^@/, "").split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const text = fields.filter(Boolean).join(" ").toLowerCase();
  return words.every((w) => text.includes(w));
}

const engagementRank = (rate: number | null, totalViews: number | undefined) =>
  rate !== null && (totalViews === undefined || totalViews >= ENGAGEMENT_FLOOR) ? rate : -1;

/** Sorted copy. Ties keep views order, so the list never jumps around. */
export function sortClips(rows: ClipRow[], sort: ClipSort): ClipRow[] {
  const byViews = [...rows].sort((a, b) => b.views - a.views);
  switch (sort) {
    case "views":
      return byViews;
    case "engagement":
      return byViews.sort((a, b) => engagementRank(b.engagementRate, b.totalViews) - engagementRank(a.engagementRate, a.totalViews));
    case "cheapest":
      return byViews.sort((a, b) => (a.ecpmCents ?? Infinity) - (b.ecpmCents ?? Infinity));
    case "spend":
      return byViews.sort((a, b) => b.spentCents - a.spentCents);
    case "newest":
      return byViews.sort((a, b) => b.postedDay.localeCompare(a.postedDay));
  }
}

export function sortCreators<T extends CreatorRow>(rows: T[], sort: CreatorSort): T[] {
  const byViews = [...rows].sort((a, b) => b.views - a.views);
  switch (sort) {
    case "views":
      return byViews;
    case "clips":
      return byViews.sort((a, b) => b.clips - a.clips);
    case "per-clip":
      return byViews.sort((a, b) => b.viewsPerClip - a.viewsPerClip);
    case "cheapest":
      return byViews.sort((a, b) => (a.ecpmCents ?? Infinity) - (b.ecpmCents ?? Infinity));
    case "engagement":
      return byViews.sort((a, b) => engagementRank(b.engagementRate, b.totalViews) - engagementRank(a.engagementRate, a.totalViews));
  }
}

/** One page of rows; a page past the end shows the last page. `from`/`to` count from 1 for "1–25 of 80". */
export function pageOf<T>(rows: T[], page: number, size = PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(Math.max(1, Math.floor(page) || 1), pages);
  const start = (current - 1) * size;
  const slice = rows.slice(start, start + size);
  return { rows: slice, page: current, pages, total: rows.length, from: slice.length ? start + 1 : 0, to: start + slice.length };
}

/** The address part for the Analytics filters (campaign, paid, platforms, dates), defaults left out. `defaultRange` is the target page's own default (Creators: all time). */
export function filtersQuery(f: AnalyticsPageData["filters"], defaultRange: AnalyticsPageData["filters"]["range"] = "30d"): string {
  const q = new URLSearchParams();
  if (f.campaign !== "all") q.set("campaign", f.campaign);
  if (f.paid !== "paid") q.set("paid", f.paid);
  if (f.platforms?.length) q.set("platforms", f.platforms.join(","));
  if (f.range !== defaultRange) q.set("range", f.range);
  if (f.range === "custom" && f.from && f.to) {
    q.set("from", f.from);
    q.set("to", f.to);
  }
  if (f.compare !== "previous") q.set("compare", f.compare);
  const s = q.toString();
  return s ? `?${s}` : "";
}
