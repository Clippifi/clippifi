import { describe, expect, it } from "vitest";
import { analyticsPageData } from "@/lib/analytics-data";
import { analyticsCsv, analyticsCsvName, analyticsSummaryText, creatorsCsv, creatorsCsvName } from "@/lib/analytics-export";
import { csvCell } from "@/lib/csv";
import { sampleAnalyticsInput } from "@/lib/sample-brand";

/** Splits one CSV line into cells (quotes and doubled quotes). */
const cells = (line: string) => [...line.matchAll(/("(?:[^"]|"")*"|[^,]*)(,|$)/g)].map((m) => m[1].replace(/^"|"$/g, "").replace(/""/g, '"')).slice(0, -1);

const page = (over: Partial<Parameters<typeof sampleAnalyticsInput>[0]> = {}) =>
  analyticsPageData(sampleAnalyticsInput({ campaign: "all", paid: "paid", platforms: null, range: "30d", from: null, to: null, compare: "previous", ...over }));

describe("analyticsCsv", () => {
  it("has a note line, a header and one row per clip on the page", () => {
    const data = page();
    const lines = analyticsCsv(data).trimEnd().split("\r\n");
    expect(lines).toHaveLength(data.videos.length + 2);
    expect(lines[0]).toContain(`${data.range.from} to ${data.range.to}`);
    expect(lines[1].startsWith("Campaign,Platform,Creator")).toBe(true);
  });

  it("adds up to the same views as the screen", () => {
    const data = page({ range: "all" });
    const rows = analyticsCsv(data).trimEnd().split("\r\n").slice(2);
    expect(rows.every((r) => cells(r).length === 16)).toBe(true);
    const views = rows.reduce((t, r) => t + Number(cells(r)[7]), 0);
    expect(views).toBe(data.summary.views);
  });

  it("follows the filters: one campaign only", () => {
    const all = page();
    const one = page({ campaign: all.campaigns[0].id });
    expect(one.videos.every((v) => v.campaignId === all.campaigns[0].id)).toBe(true);
    expect(analyticsCsv(one)).toContain(all.campaigns[0].title);
    expect(analyticsCsvName(one)).toMatch(/^analytics-[a-z0-9-]+-\d{4}-\d{2}-\d{2}-to-\d{4}-\d{2}-\d{2}\.csv$/);
  });

  it("gives an empty range just the note and the header", () => {
    const data = page({ range: "custom", from: "2026-08-01", to: "2026-08-10" });
    expect(analyticsCsv(data).trimEnd().split("\r\n")).toHaveLength(2);
  });

  it("never lets a cell run as a formula, but keeps negative numbers", () => {
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvCell(-5)).toBe("-5");
  });
});

describe("analyticsSummaryText", () => {
  it("reads as one line with views, spend, eCPM and engagement", () => {
    const text = analyticsSummaryText(page(), "1 Sep – 30 Sep 2026");
    expect(text).toMatch(/^1 Sep – 30 Sep 2026 · All campaigns: .+ views, \$[\d,.]+ spent, \$[\d.]+ eCPM, [\d.]+% engagement$/);
  });
});

describe("creatorsCsv", () => {
  it("has a note, a header and one row per creator, with campaigns and last posted", () => {
    const data = page({ range: "all" });
    const lines = creatorsCsv(data).trimEnd().split("\r\n");
    expect(lines).toHaveLength(data.creators.length + 2);
    expect(lines[1]).toBe("Creator,Handle,Campaigns,Clips,Views,Views per clip,\"Spend (USD, with fee)\",eCPM (USD),Engagement %,Last posted");
    expect(cells(lines[2])[9]).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(creatorsCsvName(data).startsWith("creators-all-campaigns-")).toBe(true);
  });
});
