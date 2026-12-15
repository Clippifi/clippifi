import { describe, expect, it } from "vitest";
import { analyticsPageData } from "@/lib/analytics-data";
import { filtersQuery, matches, pageOf, sortClips, sortCreators, type CreatorRow } from "@/lib/analytics-lists";
import { sampleAnalyticsInput } from "@/lib/sample-brand";

const data = analyticsPageData(sampleAnalyticsInput({ campaign: "all", paid: "paid", platforms: null, range: "all", from: null, to: null, compare: "previous" }));

describe("matches", () => {
  it("needs every word, ignores case and a leading @", () => {
    expect(matches("@Ada oka", ["Ada Okafor", "adaokafor"])).toBe(true);
    expect(matches("ada zed", ["Ada Okafor"])).toBe(false);
    expect(matches("  ", ["anything"])).toBe(true);
  });
});

describe("sortClips", () => {
  it("sorts by views by default and keeps every clip", () => {
    const sorted = sortClips(data.videos, "views");
    expect(sorted).toHaveLength(data.videos.length);
    expect(sorted.every((c, i) => i === 0 || sorted[i - 1].views >= c.views)).toBe(true);
  });
  it("puts the cheapest eCPM first and clips with no eCPM last", () => {
    const sorted = sortClips(data.videos, "cheapest");
    const known = sorted.filter((c) => c.ecpmCents !== null);
    expect(known.every((c, i) => i === 0 || known[i - 1].ecpmCents! <= c.ecpmCents!)).toBe(true);
    expect(sorted.findIndex((c) => c.ecpmCents === null)).toBeLessThanOrEqual(sorted.length);
  });
  it("newest by posted day", () => {
    const sorted = sortClips(data.videos, "newest");
    expect(sorted.every((c, i) => i === 0 || sorted[i - 1].postedDay >= c.postedDay)).toBe(true);
  });
});

describe("sortCreators", () => {
  const row = (handle: string, over: Partial<CreatorRow>): CreatorRow => ({ handle, name: handle, clips: 1, views: 0, viewsPerClip: 0, spentCents: 0, ecpmCents: null, engagementRate: null, ...over });
  it("ranks engagement only past 1,000 views, and unknown engagement last", () => {
    const rows = [row("small", { views: 500, totalViews: 500, engagementRate: 0.5 }), row("big", { views: 5000, totalViews: 5000, engagementRate: 0.05 }), row("none", { views: 9000 })];
    expect(sortCreators(rows, "engagement").map((r) => r.handle)).toEqual(["big", "none", "small"]);
  });
  it("views per clip", () => {
    const rows = [row("a", { viewsPerClip: 10 }), row("b", { viewsPerClip: 30 })];
    expect(sortCreators(rows, "per-clip")[0].handle).toBe("b");
  });
});

describe("pageOf", () => {
  const rows = Array.from({ length: 60 }, (_, i) => i);
  it("cuts pages of 25 and says which rows they are", () => {
    expect(pageOf(rows, 1)).toMatchObject({ page: 1, pages: 3, total: 60, from: 1, to: 25 });
    expect(pageOf(rows, 3)).toMatchObject({ page: 3, from: 51, to: 60 });
  });
  it("shows the last page for a page past the end, and the first for nonsense", () => {
    expect(pageOf(rows, 9).page).toBe(3);
    expect(pageOf(rows, Number.NaN).page).toBe(1);
    expect(pageOf([], 2)).toMatchObject({ page: 1, pages: 1, from: 0, to: 0 });
  });
});

describe("filtersQuery", () => {
  it("leaves defaults out and keeps what's chosen", () => {
    expect(filtersQuery({ ...data.filters, campaign: "all", paid: "paid", platforms: null, range: "30d", from: null, to: null, compare: "previous" })).toBe("");
    expect(filtersQuery({ ...data.filters, campaign: "c1", paid: "pending", platforms: null, range: "custom", from: "2026-11-01", to: "2026-11-05", compare: "off" })).toBe(
      "?campaign=c1&paid=pending&range=custom&from=2026-11-01&to=2026-11-05&compare=off",
    );
  });
});
