import { describe, expect, it } from "vitest";
import { analyticsSummary } from "@/lib/brand-analytics";
import { brandCostCents } from "@/lib/brand-math";
import { dayKey } from "@/lib/date-range";
import { brandPerformance, homeSample, liveBudgets, previousPerformance, reviewClips, reviewDeadlines, reviewSeries, sampleAnalyticsCampaigns, sampleAnalyticsClips, sampleBrandCampaigns, samplePendingReviews, sampleReviewHistory, waitingForReview } from "@/lib/sample-brand";
import { SAMPLE_NOW } from "@/lib/sample-data";

describe("brand performance sample", () => {
  it("counts only what happened in the range", () => {
    const week = brandPerformance("7d");
    const all = brandPerformance("all");
    expect(brandPerformance("30d").views).toBe(1_100_000); // season 4 only; season 3 ended 40 days ago
    expect(week.views).toBeLessThan(1_100_000);
    expect(all.views).toBe(3_030_000);
    expect(week.series).toHaveLength(7);
    expect(week.series.reduce((t, d) => t + d.views, 0)).toBe(week.views);
    expect(all.topClips.map((c) => c.id)).toContain("t4");
    expect(week.topClips.map((c) => c.id)).not.toContain("t4");
  });

  it("keeps the summary's money consistent", () => {
    const all = brandPerformance("all");
    expect(all.spentCents).toBe(436_590); // ($1,469 + $2,500) + 10%
    expect(all.freeViews).toBeGreaterThan(0);
    expect(all.costPer1kCents!).toBeLessThan(all.listPer1kCents!); // free views make it cheaper than list
  });

  it("splits live budgets so the parts add up", () => {
    const b = liveBudgets();
    expect(b.paidOutCents + b.owedCents + b.waitingCents + b.leftCents).toBe(b.budgetCents);
    expect(b.runwayDays).toBeGreaterThan(0);
    expect(waitingForReview().views).toBe(38_950);
  });
});

describe("budgets per campaign", () => {
  const budgetsFor = (kind: Parameters<typeof homeSample>[0]) => {
    const { campaigns, clips } = homeSample(kind);
    return liveBudgets(undefined, campaigns, clips);
  };

  it("opens on the campaign running out soonest, and the campaigns add up to the total", () => {
    const b = budgetsFor("two");
    expect(b.campaigns.map((c) => c.id)).toEqual(["studio-nine-s5", "studio-nine-s4"]);
    expect(b.campaigns.reduce((s, c) => s + c.leftCents, 0)).toBe(b.leftCents);
  });

  it("names the next step when nothing is running", () => {
    expect(budgetsFor("payment")).toMatchObject({ campaigns: [], next: { status: "awaiting_payment" } });
    expect(budgetsFor("draft").next?.status).toBe("draft");
    expect(budgetsFor("none").next).toBeNull();
  });
});

describe("review queue sample", () => {
  it("draws a growing views line that ends at the clip's views", () => {
    for (const r of samplePendingReviews) {
      const s = reviewSeries(r, r.submittedAt, new Date("2026-11-17T12:00:00Z"));
      expect(s[0].views).toBe(0);
      expect(s.at(-1)!.views).toBe(r.views);
      expect(s.every((p, i) => i === 0 || p.views >= s[i - 1].views)).toBe(true);
    }
  });

  it("makes a views spike jump at the end", () => {
    const r = samplePendingReviews.find((x) => x.warning === "views_spike")!;
    const spike = reviewSeries(r, r.submittedAt, new Date("2026-11-17T12:00:00Z"));
    const at75 = spike[Math.floor((spike.length - 1) * 0.75)].views;
    expect(at75 / spike.at(-1)!.views).toBeLessThan(0.1);
  });

  it("shows one of each state", () => {
    expect(samplePendingReviews.some((r) => r.postStatus === "missing")).toBe(true);
    expect(reviewDeadlines().overdue).toBeGreaterThanOrEqual(1);
    expect(reviewClips().some((c) => c.status === "pending" && c.dueAt === null)).toBe(true); // under the minimum: no deadline yet
    expect(sampleReviewHistory.map((h) => h.decision)).toEqual(expect.arrayContaining(["approved", "rejected"]));
  });

  it("gives every clip one shape, with unique short IDs and fee-included money", () => {
    const clips = reviewClips();
    expect(new Set(clips.map((c) => c.code)).size).toBe(clips.length);
    expect(clips.every((c) => /^[0-9a-f]{8}$/.test(c.code))).toBe(true);
    expect(clips.find((c) => c.id === "r1")!.soFarCents).toBe(3_036); // 18,400 views at $1.50/1K = $27.60, plus 10%
    expect(clips.filter((c) => c.status === "rejected").every((c) => c.soFarCents === 0)).toBe(true);
  });
});

describe("per-clip sample records", () => {
  const summary = (campaignId: string | null, from: string | null = null) =>
    analyticsSummary(sampleAnalyticsClips, sampleAnalyticsCampaigns, { campaignId, mode: "paid", platforms: null, from, to: dayKey(SAMPLE_NOW) });

  it("gives every clip one id, the Review page's clips included", () => {
    const ids = sampleAnalyticsClips.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const r of reviewClips()) expect(ids).toContain(r.id);
  });

  it("adds each campaign's approved clips up to its views and earnings, to the cent", () => {
    for (const { campaign, views } of sampleBrandCampaigns.filter((b) => b.views > 0)) {
      const s = summary(campaign.id);
      expect(s.views).toBe(views);
      expect(s.spentBeforeFeeCents).toBe(campaign.spentCents);
    }
  });

  it("matches the money the Review page shows for waiting clips", () => {
    expect(summary(null).waitingCents).toBe(brandCostCents(waitingForReview().earnedCents));
  });

  it("keeps a removed post's views and marks it", () => {
    const gone = sampleAnalyticsClips.find((c) => c.removed)!;
    expect(gone.days.reduce((s, d) => s + d.views, 0)).toBe(samplePendingReviews.find((r) => r.id === gone.id)!.views);
    expect(gone.lastReadAt.getTime()).toBeLessThan(SAMPLE_NOW.getTime());
  });

  it("gives brand Home the same numbers as Analytics for the same days", () => {
    const home = brandPerformance("30d");
    const s = summary(null, home.series[0].day);
    expect(home.views).toBe(s.views);
    expect(home.spentCents).toBe(s.spentCents);
    expect(home.costPer1kCents).toBe(s.ecpmCents);
    expect(home.freeViews).toBe(s.freeViews);
  });

  it("compares with the days just before", () => {
    const now = previousPerformance("7d")!;
    expect(now.views).toBe(summary(null, "2026-11-04").views - summary(null, "2026-11-11").views);
    expect(previousPerformance("all")).toBeNull();
  });
});
