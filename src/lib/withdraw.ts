// Withdrawal rules shown to creators before they confirm (private-docs/docs/designs/first-withdrawal.md).
// Amounts are integer cents (USD) and whole naira.

// FOUNDATION.md §9 (D2), changed 2026-12-09: $5 minimum, $350 a day in total, any number of payouts.
export const MIN_WITHDRAWAL_CENTS = 500; // $5
export const DAILY_LIMIT_CENTS = 35_000; // $350 per day, all payouts together

/** How long the payment partner (Yellow Card) holds a quoted rate. */
export const QUOTE_TTL_MS = 5 * 60 * 1000;

/** The naira the payment partner says will arrive, for a USD amount. */
export type Quote = { amountCents: number; naira: number; feeNaira: number; at: number };

/**
 * SAMPLE: a stand-in for the payment partner's quote (Yellow Card "Submit Send Request"), until
 * the engine asks for real ones (E5). Their rate already includes their margin; the fee is taken out.
 */
export function sampleQuote(amountCents: number, ngnPerUsd: number, feeNaira: number, at: number): Quote {
  const naira = Math.max(0, Math.floor((amountCents / 100) * ngnPerUsd) - feeNaira);
  return { amountCents, naira, feeNaira, at };
}

/** A quote can be sent only for the same amount and while the partner still holds it. */
export function quoteIsFresh(quote: Quote | null, amountCents: number, now: number): boolean {
  return quote !== null && quote.amountCents === amountCents && now - quote.at < QUOTE_TTL_MS;
}

/** "12.50" or "$12.50" typed by a person → cents, or null when it isn't an amount. */
export function parseAmountCents(text: string): number | null {
  const clean = text.replace(/[$,\s]/g, "");
  if (!/^\d+(\.\d{0,2})?$/.test(clean)) return null;
  const [dollars, cents = ""] = clean.split(".");
  return Number(dollars) * 100 + Number(cents.padEnd(2, "0"));
}

export type WithdrawBlock =
  | { reason: "account_waiting"; until: Date }
  | { reason: "below_minimum" }
  | { reason: "over_balance" }
  | { reason: "over_daily_limit"; leftCents: number };

/**
 * The one thing stopping this amount, or null when it can go ahead. Checked on the amount, before
 * any details are asked, so nobody gives their BVN and then hears "not today". A missing identity
 * check or bank account is not a block: the first withdrawal asks for them in the same popup.
 */
export function withdrawBlock(input: {
  amountCents: number;
  availableCents: number;
  /** Already withdrawn today (UTC), all payouts together. */
  withdrawnTodayCents: number;
  /** Only a bank account the creator switched to waits (48 hours); the first one never does. */
  account: { withdrawalsFrom: Date } | null;
  now: Date;
}): WithdrawBlock | null {
  const { amountCents, availableCents, withdrawnTodayCents, account, now } = input;
  if (account && account.withdrawalsFrom.getTime() > now.getTime()) return { reason: "account_waiting", until: account.withdrawalsFrom };
  if (amountCents < MIN_WITHDRAWAL_CENTS) return { reason: "below_minimum" };
  if (amountCents > availableCents) return { reason: "over_balance" };
  const leftCents = Math.max(0, DAILY_LIMIT_CENTS - withdrawnTodayCents);
  if (amountCents > leftCents) return { reason: "over_daily_limit", leftCents };
  return null;
}

const words = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .split(/[^A-Z]+/)
    .filter(Boolean);

/**
 * Is this bank account in the creator's own name? Runs on our side only; the creator never sees
 * it, just the bank's name for the account and, when it fails, "Use a bank account in your name".
 * Loose on purpose: word order, capitals, accents, a missing middle name and initials don't matter.
 * At least two of the bank's words must match, one of them in full ("A. OKAFOR" = "Ada Okafor").
 */
export function sameOwner(bankName: string, verifiedName: string): boolean {
  const theirs = words(bankName);
  const ours = words(verifiedName);
  const unused = [...ours];
  let full = 0;
  let initials = 0;
  for (const w of theirs.filter((w) => w.length > 1)) {
    const i = unused.indexOf(w);
    if (i >= 0) {
      unused.splice(i, 1);
      full += 1;
    }
  }
  for (const w of theirs.filter((w) => w.length === 1)) {
    const i = unused.findIndex((u) => u[0] === w);
    if (i >= 0) {
      unused.splice(i, 1);
      initials += 1;
    }
  }
  return full >= 1 && full + initials >= 2;
}
