import { describe, expect, it } from "vitest";
import { type AnalyticsCampaign, type AnalyticsClip, analyticsSummary, autoGroup, budgetPace, change, type ClipDay, cumulative, daysFromReads, groupSeries } from "@/lib/brand-analytics";
import { brandCostCents, effectiveCpmCents } from "@/lib/brand-math";

const terms = { rateCents: 200, minPayoutCents: 200, maxPerClipCents: 10_000 }; // $2 per 1K, $2 minimum, $100 cap
const at = (iso: string) => new Date(iso);
const read = (iso: string, views: number, likes = 0, comments = 0, shares = 0) => ({ at: at(iso), views, likes, comments, shares });

describe("the read contract (E4)", () => {
  it("turns running totals into daily rises on the Lagos day of the later read", () => {
    const days = daysFromReads(
      [read("2026-12-01T06:00:00Z", 1_000), read("2026-12-01T23:30:00Z", 3_000), read("2026-12-02T12:00:00Z", 4_000)],
      { submittedAt: at("2026-12-01T00:00:00Z"), terms },
    );
    expect(days.map((d) => [d.day, d.views])).toEqual([["2026-12-01", 1_000], ["2026-12-02", 3_000]]); // 23:30 UTC is Dec 2 in Lagos
  });

  it("never counts a dip and recovery twice", () => {
    const days = daysFromReads(
      [read("2026-12-01T10:00:00Z", 100, 100), read("2026-12-02T10:00:00Z", 90, 90), read("2026-12-03T10:00:00Z", 100, 100)],
      { submittedAt: at("2026-12-01T00:00:00Z"), terms },
    );
    expect(days.reduce((s, d) => s + d.likes, 0)).toBe(100);
    expect(days.reduce((s, d) => s + d.totalViews, 0)).toBe(100);
  });

  it("stops counting views after the 30-day window, at the first read past it", () => {
    const days = daysFromReads(
      [read("2026-11-15T12:00:00Z", 10_000), read("2026-12-01T06:00:00Z", 20_000), read("2026-12-05T12:00:00Z", 30_000)],
      { submittedAt: at("2026-11-01T00:00:00Z"), terms },
    );
    expect(days.reduce((s, d) => s + d.views, 0)).toBe(20_000);
    expect(days.reduce((s, d) => s + d.totalViews, 0)).toBe(30_000);
  });

  it("counts a rejected clip only up to the decision", () => {
    const days = daysFromReads(
      [read("2026-12-01T06:00:00Z", 2_000), read("2026-12-01T12:00:00Z", 5_000), read("2026-12-01T18:00:00Z", 9_000)],
      { submittedAt: at("2026-12-01T00:00:00Z"), rejectedAt: at("2026-12-01T10:00:00Z"), terms },
    );
    expect(days.reduce((s, d) => s + d.views, 0)).toBe(5_000);
  });

  it("earns through the rate, the minimum and the cap, to the cent", () => {
    const days = daysFromReads(
      [read("2026-12-01T06:00:00Z", 500), read("2026-12-02T06:00:00Z", 20_000), read("2026-12-03T06:00:00Z", 80_000)],
      { submittedAt: at("2026-12-01T00:00:00Z"), terms },
    );
    expect(days.map((d) => d.earnedCents)).toEqual([0, 4_000, 6_000]); // under the minimum, then $40, then capped at $100
  });
});

// One made-up campaign: the numbers the explainer doc walks through.
const campaigns: AnalyticsCampaign[] = [
  { id: "a", title: "A", budgetCents: 100_000, rates: { tiktok: terms } },
  { id: "b", title: "B", budgetCents: 50_000, rates: { tiktok: { ...terms, rateCents: 100 } } },
];
const day = (d: string, views: number, earnedCents: number, eng = 0): ClipDay => ({ day: d, views, totalViews: views, likes: eng, comments: 0, shares: 0, earnedCents });
const clip = (id: string, campaignId: string, outcome: AnalyticsClip["outcome"], days: ClipDay[], submitted = "2026-12-01T09:00:00Z"): AnalyticsClip => ({
  id, campaignId, platform: "tiktok", creatorName: id, handle: id, title: id, coverHue: 0,
  submittedAt: at(submitted), submittedDay: submitted.slice(0, 10), decidedAt: null, outcome, removed: false, lastReadAt: at("2026-12-05T09:00:00Z"), days,
});
const clips = [
  clip("big", "a", "approved", [day("2026-12-01", 40_000, 8_000, 1_600), day("2026-12-02", 60_000, 2_000, 2_400)]), // capped: $100 for 100K views
  clip("small", "a", "approved", [day("2026-12-02", 5_000, 1_000, 200)]),
  clip("wait", "a", "waiting", [day("2026-12-02", 8_000, 1_600, 320)]),
  clip("nope", "a", "rejected", [day("2026-12-02", 2_000, 0, 50)]),
  clip("other", "b", "approved", [day("2026-12-03", 15_000, 1_500, 300)], "2026-12-03T09:00:00Z"),
];
const all = { campaignId: null, mode: "paid" as const, platforms: null, from: "2026-12-01", to: "2026-12-03" };

describe("the summary", () => {
  it("counts approved clips in Paid, adds waiting clips in Paid + pending, never rejected ones", () => {
    const paid = analyticsSummary(clips, campaigns, all);
    const pending = analyticsSummary(clips, campaigns, { ...all, mode: "pending" });
    expect(paid.views).toBe(120_000);
    expect(pending.views).toBe(128_000);
    expect(paid.clips.map((c) => c.id)).not.toContain("nope");
    expect(paid.waitingCents).toBe(brandCostCents(1_600));
    expect(paid.submissions).toEqual({ total: 5, approved: 3, waiting: 1, rejected: 1 });
  });

  it("makes eCPM, engagement and cost per engagement recompute from the numbers shown", () => {
    const s = analyticsSummary(clips, campaigns, all);
    expect(s.spentCents).toBe(brandCostCents(12_500));
    expect(s.ecpmCents).toBe(effectiveCpmCents(s.spentCents, s.views));
    expect(s.ecpmBeforeFeeCents).toBe(effectiveCpmCents(s.spentBeforeFeeCents, s.views));
    expect(s.engagementRate).toBeCloseTo(s.engagements / s.totalViews);
    expect(s.costPerEngagementCents).toBeCloseTo(s.spentCents / s.engagements);
    expect(s.series.reduce((t, p) => t + p.spentCents, 0)).toBe(s.spentCents); // the days add up to the cent
    expect(s.series.reduce((t, p) => t + p.views, 0)).toBe(s.views);
  });

  it("weights CPM by views across campaigns and counts free views", () => {
    const s = analyticsSummary(clips, campaigns, all);
    expect(s.cpmCents).toBe(Math.round((105_000 * 200 + 15_000 * 100) / 120_000));
    expect(s.freeViews).toBe(120_000 - (50_000 + 5_000 + 15_000)); // per clip: $100 capped at $2/1K pays 50K, $10 pays 5K, $15 at $1/1K pays 15K
  });

  it("measures hits on views up to the range end, not just inside it", () => {
    const lastDay = analyticsSummary(clips, campaigns, { ...all, from: "2026-12-02", to: "2026-12-02" });
    expect(lastDay.hitRate).toBe(0.5); // "big" has 100K by Dec 2; "small" has 5K
    expect(lastDay.viewsPerApprovedClip).toBe(32_500);
  });

  it("filters by campaign and platform", () => {
    expect(analyticsSummary(clips, campaigns, { ...all, campaignId: "b" }).views).toBe(15_000);
    expect(analyticsSummary(clips, campaigns, { ...all, platforms: ["instagram"] }).views).toBe(0);
  });

  it("shows dashes, not zeros, when there is nothing to divide by", () => {
    const empty = analyticsSummary([], campaigns, all);
    expect(empty.ecpmCents).toBeNull();
    expect(empty.engagementRate).toBeNull();
    expect(empty.costPerEngagementCents).toBeNull();
    expect(empty.hitRate).toBeNull();
    expect(empty.cpmCents).toBeNull();
    expect(empty.series).toHaveLength(3);
  });

  it("starts all time at the first day with data", () => {
    expect(analyticsSummary(clips, campaigns, { ...all, from: null }).from).toBe("2026-12-01");
  });

  it("leaves out a clip with no counted views in the range, chart included", () => {
    const late = clip("late", "a", "approved", [{ day: "2026-12-03", views: 0, totalViews: 900, likes: 40, comments: 0, shares: 0, earnedCents: 0 }]);
    const s = analyticsSummary([...clips, late], campaigns, all);
    expect(s.clips.map((c) => c.id)).not.toContain("late");
    expect(s.series.reduce((t, p) => t + p.likes, 0)).toBe(s.likes);
  });

  it("puts each clip's post on the day it was submitted", () => {
    const s = analyticsSummary(clips, campaigns, all);
    expect(s.series.map((p) => p.posts)).toEqual([2, 0, 1]);
  });
});

describe("comparison and pace", () => {
  it("gives a change only when the earlier period had something", () => {
    expect(change(120, 100)).toBeCloseTo(0.2);
    expect(change(120, 0)).toBeNull();
    expect(change(null, 100)).toBeNull();
  });

  it("projects when the budget runs out from the last seven days, waiting money included", () => {
    const p = budgetPace(clips, ["a"], 70_000, "2026-12-05");
    expect(p.lastSevenDaysCents).toBe(12_600); // approved 11,000 + waiting 1,600; rejected left out
    expect(p.runwayDays).toBe(38);
    expect(p.runsOutOn).toBe("2027-01-12");
    expect(budgetPace(clips, ["a"], 70_000, "2027-01-01").runwayDays).toBeNull();
  });
});

// Timing depends on how busy the computer is, so GitHub (CI) skips it. Run it locally.
describe.skipIf(process.env.CI)("speed", () => {
  it("summarises 50 campaigns × 5,000 clips × 90 days in under 200 ms", () => {
    const many: AnalyticsClip[] = Array.from({ length: 5_000 }, (_, i) => {
      const days = Array.from({ length: 90 }, (_, d) => day(`2026-${String(9 + Math.floor(d / 30)).padStart(2, "0")}-${String((d % 30) + 1).padStart(2, "0")}`, 100, 20, 4));
      return clip(`c${i}`, `k${i % 50}`, "approved", days, "2026-09-01T09:00:00Z");
    });
    const camps = Array.from({ length: 50 }, (_, i) => ({ id: `k${i}`, title: "", budgetCents: 1, rates: { tiktok: terms } }));
    const run = () => {
      const t = performance.now();
      analyticsSummary(many, camps, { campaignId: null, mode: "paid", platforms: null, from: "2026-09-01", to: "2026-11-30" });
      return performance.now() - t;
    };
    run(); // a server stays warm: the first runs pay for compiling
    run();
    expect(Math.min(run(), run(), run())).toBeLessThan(200);
  });
});

describe("chart grouping", () => {
  const pt = (d: string, views: number) => ({ day: d, views, likes: 0, comments: 0, shares: 0, spentCents: views, posts: 1 });
  const days = ["2026-11-27", "2026-11-28", "2026-11-29", "2026-11-30", "2026-12-01", "2026-12-07"].map((d) => pt(d, 10));

  it("groups weeks from Monday, labelling a partial first week with its real start", () => {
    const weeks = groupSeries(days, "week");
    expect(weeks.map((w) => [w.day, w.views])).toEqual([["2026-11-27", 30], ["2026-11-30", 20], ["2026-12-07", 10]]);
  });

  it("groups calendar months and keeps every total", () => {
    const months = groupSeries(days, "month");
    expect(months.map((m) => [m.day, m.views, m.posts])).toEqual([["2026-11-27", 40, 4], ["2026-12-01", 20, 2]]);
  });

  it("picks days up to 90, then weeks, then months", () => {
    expect(autoGroup(90)).toBe("day");
    expect(autoGroup(91)).toBe("week");
    expect(autoGroup(401)).toBe("month");
  });

  it("makes running totals for the Cumulative view", () => {
    expect(cumulative(days).map((p) => p.views)).toEqual([10, 20, 30, 40, 50, 60]);
  });
});
