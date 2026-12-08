// Regression: ISSUE-002 — Fund receipt showed the wrong "You paid" and "New budget"
// Found by /qa on 2026-12-08
// Report: .gstack/qa-reports/run-20261208T100833Z/qa-report-localhost-2026-12-08.md
import { describe, expect, it } from "vitest";
import { fundTotals } from "./brand-math";

describe("fund checkout totals", () => {
  it("a first funding's new budget is the amount funded, not the draft's plan added to it", () => {
    // A $3,000 draft funded with $200: the budget is $200, not $3,200.
    expect(fundTotals({ mode: "fund", currentBudgetCents: 300_000, addCents: 20_000, creditCents: 0, useCredit: false }).newBudgetCents).toBe(20_000);
    // Adding $200 to a live $3,000 campaign makes it $3,200.
    expect(fundTotals({ mode: "add", currentBudgetCents: 300_000, addCents: 20_000, creditCents: 0, useCredit: false }).newBudgetCents).toBe(320_000);
  });

  it("credit that covers budget and fee leaves nothing to pay", () => {
    // $200 + $20 fee, $312.40 credit: $220 of credit used, $0 charged, no processing.
    const t = fundTotals({ mode: "fund", currentBudgetCents: 0, addCents: 20_000, creditCents: 31_240, useCredit: true });
    expect(t).toMatchObject({ feeCents: 2_000, creditAppliedCents: 22_000, toPayCents: 0, processingCents: 0, totalCents: 0, creditOnly: true });
  });

  it("credit pays first and processing is only on the rest; off by default means none used", () => {
    // $3,000 + $300 fee − $312.40 credit = $2,987.60, plus 1.5% processing.
    const on = fundTotals({ mode: "fund", currentBudgetCents: 0, addCents: 300_000, creditCents: 31_240, useCredit: true });
    expect(on).toMatchObject({ creditAppliedCents: 31_240, toPayCents: 298_760, creditOnly: false });
    expect(on.totalCents).toBe(298_760 + on.processingCents);
    expect(fundTotals({ mode: "fund", currentBudgetCents: 0, addCents: 300_000, creditCents: 31_240, useCredit: false }).creditAppliedCents).toBe(0);
  });
});
