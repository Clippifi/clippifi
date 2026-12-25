// Money as the brand sees it (FOUNDATION.md §4): the brand pays creators' earnings at its own
// rates plus Clippifi's 10% brand fee, charged only on delivered work. Amounts are integer cents.

/** Clippifi's fee on the brand side, on top of what creators earn. In basis points. */
export const BRAND_FEE_BPS = 1000;

/** The smallest budget a campaign can be funded with (FOUNDATION.md §3). */
export const MIN_CAMPAIGN_BUDGET_CENTS = 20_000; // $200

/** Our fee on an amount of delivered work, rounded down to whole cents. */
export function brandFeeCents(deliveredCents: number): number {
  return Math.floor((deliveredCents * BRAND_FEE_BPS) / 10_000);
}

/** What delivered work costs the brand: creators' earnings at the brand's rates, plus our fee. */
export function brandCostCents(deliveredCents: number): number {
  return deliveredCents + brandFeeCents(deliveredCents);
}

/**
 * SAMPLE: the payment gateway's fee, estimated so Fund can show "about $16". The gateway adds
 * its real fee for the method the brand picks (PRODUCT.md 2026-12-01); we never charge this.
 * Replace with the chosen gateway's published rates.
 */
export const PROCESSING_ESTIMATE_BPS = 150;

/** About what the gateway will add on top of a charge, rounded to whole cents. */
export function processingEstimateCents(chargeCents: number): number {
  return Math.round((chargeCents * PROCESSING_ESTIMATE_BPS) / 10_000);
}

/**
 * The Fund popup's sums. The 10% fee is on the whole amount, the part paid with credit included;
 * credit pays first (only when switched on) and processing is only on what's left. A first funding
 * ("fund") sets the budget; a top-up ("add") adds to it.
 */
export function fundTotals({ mode, currentBudgetCents, addCents, creditCents, useCredit }: { mode: "fund" | "add"; currentBudgetCents: number; addCents: number; creditCents: number; useCredit: boolean }) {
  const feeCents = brandFeeCents(addCents);
  const creditAppliedCents = useCredit ? Math.min(creditCents, addCents + feeCents) : 0;
  const toPayCents = addCents + feeCents - creditAppliedCents;
  const processingCents = toPayCents > 0 ? processingEstimateCents(toPayCents) : 0;
  return {
    feeCents,
    creditAppliedCents,
    toPayCents,
    processingCents,
    totalCents: toPayCents + processingCents,
    creditOnly: creditAppliedCents > 0 && toPayCents === 0,
    newBudgetCents: mode === "add" ? currentBudgetCents + addCents : addCents,
  };
}

/**
 * What the brand actually paid per 1,000 verified views, fee included: the number to compare
 * with ads. Null before any views, rather than a misleading $0.
 */
export function effectiveCpmCents(costCents: number, views: number): number | null {
  return views > 0 ? Math.round((costCents * 1000) / views) : null;
}

// ── Brand performance (docs: brand-side MVP plan, "Brand Home performance summary") ──
// The engine computes these from daily view snapshots per clip and timestamped ledger entries.

/** Views a campaign's creator earnings paid for at its rate. */
export function paidViews(earnedCents: number, rateCents: number): number {
  return rateCents > 0 ? Math.floor((earnedCents * 1000) / rateCents) : 0;
}

/**
 * Views the brand didn't pay for: views before a clip's minimum and after its cap. Never
 * negative (rounding can't make the brand "owe" views).
 */
export function freeViews(views: number, earnedCents: number, rateCents: number): number {
  return Math.max(0, views - paidViews(earnedCents, rateCents));
}

/**
 * What those views would have cost at the campaign's rate plus our fee, with no free views:
 * the "list price" the real cost is compared with.
 */
export function listCostCents(views: number, rateCents: number): number {
  return brandCostCents(Math.round((views * rateCents) / 1000));
}

/** How much less than list the brand paid, as a share (0.27 = 27%). Null without a list cost. */
export function savedShare(costCents: number, listCents: number): number | null {
  return listCents > 0 ? Math.max(0, 1 - costCents / listCents) : null;
}

/**
 * Whole days the budget left lasts at the last seven days' average spend. Null when nothing
 * was spent this week (no pace to project).
 */
export function runwayDays(leftCents: number, lastSevenDaysSpentCents: number): number | null {
  if (lastSevenDaysSpentCents <= 0) return null;
  return Math.floor(leftCents / (lastSevenDaysSpentCents / 7));
}

/**
 * Campaigns in the order their money runs out: already empty first, then fewest days left, then ones
 * with no spending this week (least money first). Paused ones spend nothing, so they come last.
 */
export function runsOutFirst<T extends { leftCents: number; runwayDays: number | null; paused: boolean }>(rows: T[]): T[] {
  const days = (r: T) => (r.leftCents === 0 ? -1 : (r.runwayDays ?? Number.MAX_SAFE_INTEGER));
  return [...rows].sort((a, b) => Number(a.paused) - Number(b.paused) || days(a) - days(b) || a.leftCents - b.leftCents);
}

/** Change from the previous period as a share (0.18 = +18%). Null when there's nothing to compare. */
export function changeShare(current: number, previous: number): number | null {
  return previous > 0 ? current / previous - 1 : null;
}

// ── Analytics (docs/designs/brand-analytics.md §3) ──

/** The share of viewers who liked, commented or shared (0.04 = 4%). Null with no views. */
export function engagementRate(engagements: number, views: number): number | null {
  return views > 0 ? engagements / views : null;
}

/** What one like, comment or share cost, in cents (fractional). Null before any. */
export function costPerEngagementCents(costCents: number, engagements: number): number | null {
  return engagements > 0 ? costCents / engagements : null;
}

/** Views that make a clip a "hit": past a typical approved clip (about 10K views). */
export const HIT_VIEWS = 10_000;

/** The share of approved clips that passed HIT_VIEWS. Null with no approved clips. */
export function hitRate(hits: number, approvedClips: number): number | null {
  return approvedClips > 0 ? hits / approvedClips : null;
}

/** Average views per approved clip. Null with no approved clips. */
export function viewsPerClip(views: number, approvedClips: number): number | null {
  return approvedClips > 0 ? Math.round(views / approvedClips) : null;
}

/**
 * Budget parts as the brand pays them, our fee included, so they add up to the cent with every
 * other fee-included figure (Spent = paid out + owed). Converts running totals, not each part, so
 * rounding can't open a one-cent gap.
 */
export function budgetPartsWithFee(parts: { paidOutCents: number; owedCents: number; waitingCents: number; budgetCents: number }) {
  const paid = brandCostCents(parts.paidOutCents);
  const earned = brandCostCents(parts.paidOutCents + parts.owedCents);
  const held = brandCostCents(parts.paidOutCents + parts.owedCents + parts.waitingCents);
  const total = brandCostCents(parts.budgetCents);
  return { paidOutCents: paid, owedCents: earned - paid, waitingCents: held - earned, leftCents: total - held, totalCents: total };
}
