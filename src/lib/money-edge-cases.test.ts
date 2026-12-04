import { describe, expect, it } from "vitest";
import { brandCostCents, budgetPartsWithFee, savedShare } from "@/lib/brand-math";
import { budgetLeftCents, estimateClipEarnings, takeHomeCents, takeHomeEarnings } from "@/lib/campaign-math";
import { nairaEstimate, parseAmountCents, withdrawBlock } from "@/lib/withdraw";

const now = new Date("2026-12-04T12:00:00Z");
const verifiedReady = { withdrawalsFrom: new Date("2026-12-01T00:00:00Z") };
const validWithdraw = {
  amountCents: 2_500,
  availableCents: 10_000,
  withdrawalsToday: 0,
  identityVerified: true,
  account: verifiedReady,
  now,
};

describe("money & ledger invariants (closing gaps)", () => {
  it("conserves exact cents in budgetPartsWithFee when commitments fit within budget", () => {
    for (let i = 1; i <= 100; i++) {
      const paidOutCents = i * 137;
      const owedCents = (i * 41) % 5_000;
      const waitingCents = (i * 29) % 3_000;
      const budgetCents = paidOutCents + owedCents + waitingCents + i * 73;
      const parts = budgetPartsWithFee({ paidOutCents, owedCents, waitingCents, budgetCents });
      expect(parts.paidOutCents + parts.owedCents + parts.waitingCents + parts.leftCents).toBe(parts.totalCents);
      expect(parts.totalCents).toBe(brandCostCents(budgetCents));
      expect(parts.owedCents).toBeGreaterThanOrEqual(0);
      expect(parts.waitingCents).toBeGreaterThanOrEqual(0);
      expect(parts.leftCents).toBeGreaterThanOrEqual(0);
    }
  });

  // BUG HUNT: budgetPartsWithFee returns negative leftCents if waiting/spent exceeds budget
  // (e.g. a clip spikes between 6-hour snapshots), whereas budgetLeftCents clamps to 0.
  it.fails("clamps leftCents at zero in budgetPartsWithFee when held exceeds budget", () => {
    const parts = budgetPartsWithFee({
      paidOutCents: 15_000,
      owedCents: 3_000,
      waitingCents: 5_000,
      budgetCents: 20_000,
    });
    expect(parts.leftCents).toBeGreaterThanOrEqual(0);
  });

  it("keeps savedShare within [0, 1] and handles zero list cost", () => {
    expect(savedShare(1_000, 0)).toBeNull();
    expect(savedShare(5_000, 3_000)).toBe(0);
    expect(budgetLeftCents({ budgetCents: 1_000, spentCents: 1_500 })).toBe(0);
  });

  it("applies creator take-home fee after clip cap, never double-discounting", () => {
    const terms = { rateCents: 155, minPayoutCents: 200, maxPerClipCents: 10_000 };
    // At 100,000 views raw is capped at $100.00 -> take-home is $90.00 (9,000 cents).
    expect(takeHomeEarnings(100_000, terms)).toBe(9_000);
    expect(takeHomeCents(155)).toBe(139);
  });

  // BUG HUNT: NaN fails `< viewsToMinimum` comparison (`false`), propagating NaN through money math.
  it.fails("returns 0 instead of NaN when views passed to estimateClipEarnings is NaN", () => {
    const terms = { rateCents: 150, minPayoutCents: 200, maxPerClipCents: 10_000 };
    expect(estimateClipEarnings(Number.NaN, terms)).toBe(0);
  });
});

describe("withdraw & amount parsing boundary probes", () => {
  it("rejects scientific notation, negative signs, and multi-dot numbers in parseAmountCents", () => {
    expect(parseAmountCents("1e5")).toBeNull();
    expect(parseAmountCents("-10.00")).toBeNull();
    expect(parseAmountCents("10.0.0")).toBeNull();
    expect(parseAmountCents(".50")).toBeNull();
    expect(parseAmountCents("12.")).toBe(1200);
  });

  // BUG HUNT: enormous strings overflow Number.MAX_SAFE_INTEGER and silently lose cent precision.
  it.fails("rejects oversized amounts above Number.MAX_SAFE_INTEGER in parseAmountCents", () => {
    const parsed = parseAmountCents("999999999999999");
    expect(parsed === null || Number.isSafeInteger(parsed)).toBe(true);
  });

  // BUG HUNT: NaN amountCents fails every `<` and `>` comparison and slips through as null (allowed).
  it.fails("rejects NaN amountCents in withdrawBlock", () => {
    expect(withdrawBlock({ ...validWithdraw, amountCents: Number.NaN })).not.toBeNull();
  });

  // BUG HUNT: fractional cents (e.g., 500.5) pass integer-cent domain rule without rejection.
  it.fails("rejects fractional non-integer cents in withdrawBlock", () => {
    expect(withdrawBlock({ ...validWithdraw, amountCents: 500.5 })).not.toBeNull();
  });

  // BUG HUNT: Invalid Date on account.withdrawalsFrom makes getTime() NaN, bypassing the 48h wait.
  it.fails("does not bypass the 48-hour hold if withdrawalsFrom is an Invalid Date", () => {
    expect(withdrawBlock({ ...validWithdraw, account: { withdrawalsFrom: new Date("not-a-date") } })).not.toBeNull();
  });

  // BUG HUNT: NaN input propagates through Math.max(0, NaN) in nairaEstimate.
  it.fails("never returns NaN from nairaEstimate when inputs are non-finite", () => {
    expect(Number.isFinite(nairaEstimate(Number.NaN, 1500, 50))).toBe(true);
  });
});
