"use client";

import { useSyncExternalStore } from "react";
import { useTabState } from "@/hooks/use-tab-state";
import { campaignStateKey } from "@/lib/campaign-sync";
import { sampleBilling, sampleBrandCampaigns, type BillingEntry } from "@/lib/sample-brand";

// The brand's Clippifi credit (PRODUCT.md 2026-12-04/08), one source for Billing and the Fund
// popup. SAMPLE until the ledger (E1): the sample history plus what the brand did on this device:
// refunds requested on campaign pages (Pending), withdrawals, and credit used to fund campaigns.

type Moved = { id: string; at: string; cents: number; title?: string };

const noSubscribe = () => () => {};
function readRequestedRefunds(): string {
  try {
    return JSON.stringify(
      sampleBrandCampaigns
        .map(({ campaign }) => ({
          id: campaign.id,
          title: campaign.title,
          state: localStorage.getItem(campaignStateKey(campaign.id)),
          cents: localStorage.getItem(`clippifi:campaign-refund:${campaign.id}`),
        }))
        .filter((r) => r.state === '"refunding"' && r.cents !== null),
    );
  } catch {
    return "[]";
  }
}

export function useBrandCredit(today: string) {
  const refundsRaw = useSyncExternalStore(noSubscribe, readRequestedRefunds, () => "[]");
  const [withdrawals, setWithdrawals] = useTabState<Moved[]>("clippifi:billing:withdrawals", [], "device");
  const [used, setUsed] = useTabState<Moved[]>("clippifi:billing:used", [], "device");
  const bank = sampleBilling.bank;

  const pending: BillingEntry[] = (JSON.parse(refundsRaw) as { id: string; title: string; cents: string }[]).map((r) => ({
    id: `refund-${r.id}`,
    kind: "refund",
    title: `Refund from ${r.title}`,
    at: today,
    amountCents: Number(r.cents),
    status: "pending",
  }));
  const entries: BillingEntry[] = [
    ...pending,
    ...used.map((u): BillingEntry => ({ id: u.id, kind: "used", title: `Used for ${u.title ?? "a campaign"}`, at: u.at, amountCents: -u.cents, status: "done" })),
    ...withdrawals.map((w): BillingEntry => ({ id: w.id, kind: "withdrawal", title: `Withdrawal to ${bank}`, at: w.at, amountCents: -w.cents, status: "on_its_way" })),
    ...sampleBilling.entries,
  ].sort((a, b) => b.at.localeCompare(a.at));

  return {
    bank,
    entries,
    creditCents: entries.filter((e) => e.status !== "pending").reduce((sum, e) => sum + e.amountCents, 0),
    pendingCents: pending.reduce((sum, e) => sum + e.amountCents, 0),
    withdraw: (cents: number) => setWithdrawals((list) => [{ id: `w-${Date.now()}`, at: today, cents }, ...list]),
    use: (cents: number, title: string) => setUsed((list) => [{ id: `u-${Date.now()}`, at: today, cents, title }, ...list]),
  };
}
