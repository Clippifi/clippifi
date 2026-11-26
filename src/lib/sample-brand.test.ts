import { describe, expect, it } from "vitest";
import { brandPerformance, liveBudgets, waitingForReview } from "@/lib/sample-brand";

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
    expect(waitingForReview().views).toBe(25_750);
  });
});
