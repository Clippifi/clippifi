import { describe, expect, it } from "vitest";
import { brandCostCents, brandFeeCents, budgetPartsWithFee, changeShare, effectiveCpmCents, freeViews, listCostCents, MIN_CAMPAIGN_BUDGET_CENTS, paidViews, processingEstimateCents, runsOutFirst, runwayDays, savedShare } from "./brand-math";

describe("brand money", () => {
  it("estimates the gateway's processing fee on the whole charge", () => {
    expect(processingEstimateCents(110_000)).toBe(1_650); // $1,100 charged, about $16.50 added
    expect(processingEstimateCents(0)).toBe(0);
  });

  it("charges the 10% fee on top of delivered work, rounded down", () => {
    expect(brandFeeCents(146_900)).toBe(14_690);
    expect(brandCostCents(146_900)).toBe(161_590); // $1,469 of work costs $1,615.90
    expect(brandCostCents(5)).toBe(5); // 0.5¢ fee rounds down to nothing
    expect(brandCostCents(0)).toBe(0);
  });

  it("works out the effective cost per 1,000 views, fee included", () => {
    expect(effectiveCpmCents(161_590, 1_100_000)).toBe(147); // $1.47 per 1,000
    expect(effectiveCpmCents(0, 0)).toBeNull(); // no views yet: no number, not $0
  });

  it("keeps the $200 minimum budget", () => {
    expect(MIN_CAMPAIGN_BUDGET_CENTS).toBe(20_000);
  });

  it("counts the views the brand paid for and the free ones", () => {
    // $1,469 earned at $1.50 per 1,000 paid for 979,333 views; 1.1M were delivered.
    expect(paidViews(146_900, 150)).toBe(979_333);
    expect(freeViews(1_100_000, 146_900, 150)).toBe(120_667);
    expect(freeViews(500, 146_900, 150)).toBe(0); // never negative
    expect(paidViews(100, 0)).toBe(0);
  });

  it("compares the real cost with the list price, fee included on both", () => {
    expect(listCostCents(1_100_000, 150)).toBe(181_500); // $1,650 + $165
    expect(savedShare(161_590, 181_500)).toBeCloseTo(0.1097, 3);
    expect(savedShare(100, 0)).toBeNull();
    expect(savedShare(200, 100)).toBe(0); // never a negative saving
  });

  it("projects the budget runway from this week's pace", () => {
    expect(runwayDays(253_100, 146_900)).toBe(12); // $2,531 left at ~$210 a day
    expect(runwayDays(253_100, 0)).toBeNull();
  });

  it("compares a period with the one before it", () => {
    expect(changeShare(118, 100)).toBeCloseTo(0.18);
    expect(changeShare(80, 100)).toBeCloseTo(-0.2);
    expect(changeShare(50, 0)).toBeNull(); // nothing before: no trend, not +∞
  });

  it("puts budget parts on the fee-included basis without a rounding gap", () => {
    const b = budgetPartsWithFee({ paidOutCents: 98_423, owedCents: 48_477, waitingCents: 3_690, budgetCents: 400_000 });
    expect(b.totalCents).toBe(440_000);
    expect(b.paidOutCents + b.owedCents).toBe(brandCostCents(98_423 + 48_477)); // equals Spent: $1,615.90
    expect(b.paidOutCents + b.owedCents + b.waitingCents + b.leftCents).toBe(b.totalCents);
    expect(b.waitingCents).toBe(4_059); // the Spent card's "+$40.59 if you approve"
  });
});

describe("runsOutFirst", () => {
  const row = (id: string, leftCents: number, runwayDays: number | null, paused = false) => ({ id, leftCents, runwayDays, paused });

  it("puts empty campaigns first, then fewest days left, then quiet ones, paused last", () => {
    const rows = [row("paused", 100, null, true), row("quiet", 5_000, null), row("month", 300_000, 30), row("days", 5_000, 3), row("empty", 0, 0)];
    expect(runsOutFirst(rows).map((r) => r.id)).toEqual(["empty", "days", "month", "quiet", "paused"]);
  });

  it("breaks a tie by the least money left", () => {
    expect(runsOutFirst([row("more", 900, 2), row("less", 400, 2)]).map((r) => r.id)).toEqual(["less", "more"]);
  });
});
