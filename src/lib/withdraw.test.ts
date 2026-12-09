import { describe, expect, it } from "vitest";
import { QUOTE_TTL_MS, parseAmountCents, quoteIsFresh, sameOwner, sampleQuote, withdrawBlock } from "./withdraw";

const now = new Date("2026-11-17T12:00:00Z");
const ready = { withdrawalsFrom: new Date("2026-11-01T00:00:00Z") };
const base = { amountCents: 5000, availableCents: 10500, withdrawnTodayCents: 0, account: ready, now };

describe("sampleQuote", () => {
  it("converts at the partner's rate and takes their fee out", () => {
    // $42.50 × ₦1,500 = ₦63,750, minus ₦100
    expect(sampleQuote(4250, 1500, 100, 0).naira).toBe(63650);
  });
  it("never goes below zero", () => {
    expect(sampleQuote(1, 1500, 100, 0).naira).toBe(0);
  });
});

describe("quoteIsFresh", () => {
  const q = sampleQuote(4250, 1500, 100, 1_000);
  it("holds for five minutes, for the same amount", () => {
    expect(quoteIsFresh(q, 4250, 1_000 + QUOTE_TTL_MS - 1)).toBe(true);
    expect(quoteIsFresh(q, 4250, 1_000 + QUOTE_TTL_MS)).toBe(false);
    expect(quoteIsFresh(q, 4300, 1_001)).toBe(false);
    expect(quoteIsFresh(null, 4250, 1_001)).toBe(false);
  });
});

describe("parseAmountCents", () => {
  it("reads what people type", () => {
    expect(parseAmountCents("50")).toBe(5000);
    expect(parseAmountCents("$1,250.5")).toBe(125050);
    expect(parseAmountCents("0.07")).toBe(7);
  });
  it("rejects what isn't an amount", () => {
    expect(parseAmountCents("")).toBeNull();
    expect(parseAmountCents("12.345")).toBeNull();
    expect(parseAmountCents("-5")).toBeNull();
    expect(parseAmountCents("ten")).toBeNull();
  });
});

describe("withdrawBlock", () => {
  it("lets a normal withdrawal through", () => {
    expect(withdrawBlock(base)).toBeNull();
  });
  it("never blocks a first withdrawal for a missing account: the popup asks for it", () => {
    expect(withdrawBlock({ ...base, account: null })).toBeNull();
  });
  it("makes a switched-to account wait until its time", () => {
    const until = new Date("2026-11-18T09:00:00Z");
    expect(withdrawBlock({ ...base, account: { withdrawalsFrom: until } })).toEqual({ reason: "account_waiting", until });
  });
  it("allows several payouts a day, up to $350 in total", () => {
    expect(withdrawBlock({ ...base, amountCents: 5000, withdrawnTodayCents: 30000 })).toBeNull();
    expect(withdrawBlock({ ...base, amountCents: 5001, withdrawnTodayCents: 30000 })).toEqual({ reason: "over_daily_limit", leftCents: 5000 });
  });
  it("applies the $5 minimum, the balance and the $350 daily limit", () => {
    expect(withdrawBlock({ ...base, amountCents: 499 })).toEqual({ reason: "below_minimum" });
    expect(withdrawBlock({ ...base, amountCents: 500 })).toBeNull();
    expect(withdrawBlock({ ...base, amountCents: 10501 })).toEqual({ reason: "over_balance" });
    expect(withdrawBlock({ ...base, availableCents: 500000, amountCents: 35000 })).toBeNull();
    expect(withdrawBlock({ ...base, availableCents: 500000, amountCents: 35001 })).toEqual({ reason: "over_daily_limit", leftCents: 35000 });
  });
});

describe("sameOwner", () => {
  const verified = "Ada Chioma Okafor";
  it("passes the creator's own account, however the bank writes it", () => {
    expect(sameOwner("ADA CHIOMA OKAFOR", verified)).toBe(true);
    expect(sameOwner("OKAFOR ADA", verified)).toBe(true);
    expect(sameOwner("ADA C. OKAFOR", verified)).toBe(true);
    expect(sameOwner("A. OKAFOR", verified)).toBe(true);
    expect(sameOwner("Okafor, Adà", verified)).toBe(true);
  });
  it("stops someone else's account", () => {
    expect(sameOwner("EMEKA OKAFOR", verified)).toBe(false);
    expect(sameOwner("ADA STORES LTD", verified)).toBe(false);
    expect(sameOwner("A. C.", verified)).toBe(false);
    expect(sameOwner("OKAFOR", verified)).toBe(false);
  });
});
