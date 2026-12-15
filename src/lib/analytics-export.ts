// Brand Analytics export (CSV) and Copy summary. Both take the page data the screen shows, so the
// numbers always match the screen (docs/designs/brand-analytics.md §7).

import type { AnalyticsPageData } from "@/lib/analytics-data";
import { csvFile, csvRow } from "@/lib/csv";
import { formatCompact, formatUSD } from "@/lib/format";

const PLATFORM: Record<string, string> = { tiktok: "TikTok", instagram: "Instagram", youtube: "YouTube" };
const STATUS: Record<string, string> = { approved: "Approved", waiting: "Waiting for review", rejected: "Rejected" };
const dollars = (cents: number) => (cents / 100).toFixed(2);
const percent = (share: number | null) => (share === null ? "" : (share * 100).toFixed(2));

/** The selected campaign's name, or null for all campaigns. */
export function campaignTitle(data: AnalyticsPageData): string | null {
  return data.filters.campaign === "all" ? null : (data.campaigns.find((c) => c.id === data.filters.campaign)?.title ?? null);
}

/** One row per clip, the same clips and numbers as the page. Money in US dollars, fee included unless said. */
export function analyticsCsv(data: AnalyticsPageData): string {
  const titles = new Map(data.campaigns.map((c) => [c.id, c.title]));
  const counting = data.filters.paid === "pending" ? "approved and waiting clips" : "approved clips";
  return csvFile([
    csvRow([`Clippifi Analytics, ${data.range.from} to ${data.range.to}, ${campaignTitle(data) ?? "all campaigns"}, ${counting}. As of ${data.now}.`]),
    csvRow(["Campaign", "Platform", "Creator", "Handle", "Clip", "Posted", "Status", "Counted views", "Total views", "Likes", "Comments", "Shares", "Engagement %", "Spend (USD, with fee)", "Spend before fee (USD)", "eCPM (USD)"]),
    ...data.videos.map((v) =>
      csvRow([
        titles.get(v.campaignId) ?? v.campaignId,
        PLATFORM[v.platform] ?? v.platform,
        v.creatorName,
        v.handle,
        v.title,
        v.postedDay,
        v.removed ? `${STATUS[v.outcome]} (removed from ${PLATFORM[v.platform] ?? v.platform})` : STATUS[v.outcome],
        v.views,
        v.totalViews,
        v.likes,
        v.comments,
        v.shares,
        percent(v.engagementRate),
        dollars(v.spentCents),
        dollars(v.spentBeforeFeeCents),
        v.ecpmCents === null ? "" : dollars(v.ecpmCents),
      ]),
    ),
  ]);
}

/** A file name like "analytics-season-4-2026-11-16-to-2026-12-15.csv". */
export function analyticsCsvName(data: AnalyticsPageData): string {
  const slug = (campaignTitle(data) ?? "all-campaigns").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "campaign";
  return `analytics-${slug}-${data.range.from}-to-${data.range.to}.csv`;
}

/** One line to paste in a chat or email: "1 Sep – 30 Sep 2026 · Season 4: 1.1M views, $1,210.00 spent, …". */
export function analyticsSummaryText(data: AnalyticsPageData, rangeLabel: string): string {
  const s = data.summary;
  const parts = [`${formatCompact(s.views)} views`, `${formatUSD(s.spentCents)} spent`];
  if (s.ecpmCents !== null) parts.push(`${formatUSD(s.ecpmCents)} eCPM`);
  if (s.engagementRate !== null) parts.push(`${(s.engagementRate * 100).toFixed(1)}% engagement`);
  return `${rangeLabel} · ${campaignTitle(data) ?? "All campaigns"}: ${parts.join(", ")}`;
}

/** The Creators page as a CSV: one row per creator, the same numbers and filters as the screen. */
export function creatorsCsv(data: AnalyticsPageData): string {
  return csvFile([
    csvRow([`Clippifi creators, ${data.range.from} to ${data.range.to}, ${campaignTitle(data) ?? "all campaigns"}. As of ${data.now}.`]),
    csvRow(["Creator", "Handle", "Campaigns", "Clips", "Views", "Views per clip", "Spend (USD, with fee)", "eCPM (USD)", "Engagement %", "Last posted"]),
    ...data.creators.map((c) =>
      csvRow([c.name, c.handle, c.campaigns, c.clips, c.views, c.viewsPerClip, dollars(c.spentCents), c.ecpmCents === null ? "" : dollars(c.ecpmCents), percent(c.engagementRate), c.lastPostedDay]),
    ),
  ]);
}

export function creatorsCsvName(data: AnalyticsPageData): string {
  return analyticsCsvName(data).replace(/^analytics-/, "creators-");
}
