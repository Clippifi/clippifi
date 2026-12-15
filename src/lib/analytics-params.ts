// What the brand is looking at on /b/analytics lives in the address (CLAUDE.md state rule): Back,
// reload and a shared link keep the view. One set of parsers for the server page and the screen.

import { createSearchParamsCache, parseAsArrayOf, parseAsString, parseAsStringLiteral } from "nuqs/server";
import { RANGE_PRESETS } from "@/lib/date-range";

export const CHART_METRICS = ["views", "likes", "comments", "shares", "spend"] as const;
export type ChartMetric = (typeof CHART_METRICS)[number];
export const VIDEO_SORTS = ["views", "engagement", "cheapest"] as const;
export type VideoSort = (typeof VIDEO_SORTS)[number];

/** Keys that change which data the server computes (they reload the slice). */
export const dataParams = {
  campaign: parseAsString.withDefault("all"),
  paid: parseAsStringLiteral(["paid", "pending"] as const).withDefault("paid"),
  platforms: parseAsArrayOf(parseAsStringLiteral(["tiktok", "instagram", "youtube"] as const)),
  range: parseAsStringLiteral(RANGE_PRESETS).withDefault("30d"),
  from: parseAsString,
  to: parseAsString,
  compare: parseAsStringLiteral(["previous", "year", "off"] as const).withDefault("previous"),
};

/** Keys the screen handles on its own (no reload). */
export const viewParams = {
  metric: parseAsStringLiteral(CHART_METRICS).withDefault("views"),
  mode: parseAsStringLiteral(["daily", "cumulative"] as const).withDefault("daily"),
  group: parseAsStringLiteral(["day", "week", "month"] as const),
  vsort: parseAsStringLiteral(VIDEO_SORTS).withDefault("views"),
  clip: parseAsString,
};

export const analyticsSearchParams = createSearchParamsCache({ ...dataParams, ...viewParams });

/** Creators: the same data keys, all time by default (people, not a period's results). */
export const creatorsSearchParams = createSearchParamsCache({
  ...dataParams,
  range: parseAsStringLiteral(RANGE_PRESETS).withDefault("all"),
  tab: parseAsStringLiteral(["all", "active", "blocked"] as const).withDefault("all"),
});
