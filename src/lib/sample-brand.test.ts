import { describe, expect, it } from "vitest";
import { brandPerformance, liveBudgets, reviewClips, reviewDeadlines, reviewSeries, samplePendingReviews, sampleReviewHistory, waitingForReview } from "@/lib/sample-brand";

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
