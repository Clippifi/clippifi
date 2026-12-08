"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { MoneyHero } from "@/components/app/money-hero";
import { ResponsiveDialog } from "@/components/app/responsive-dialog";
import { StatTile, StatTiles } from "@/components/app/stat-tile";
import { EmptyState } from "@/components/app/empty-state";
import { Bank, Plus, Timer, Wallet } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTabState } from "@/hooks/use-tab-state";
import { campaignStateKey } from "@/lib/campaign-sync";
import { formatDate, formatUSD } from "@/lib/format";
import { sampleBrandCampaigns, type BillingEntry } from "@/lib/sample-brand";
import { parseAmountCents } from "@/lib/withdraw";
import { SUPPORT_EMAIL } from "@/lib/site";
import { cn } from "@/lib/utils";

// Billing (D4.6; plan: private-docs/docs/designs/billing.md). Only money that left a campaign:
// a refund request from an ended campaign shows as Pending while Clippifi reviews it, then becomes
// Credit; credit funds another campaign or goes back to the bank the brand paid from. Campaign
// funds themselves stay with each campaign ("we are not a bank", user 2026-12-08).
// SAMPLE: the brand's own refund requests (campaign page) and withdrawals live on this device.

const MIN_WITHDRAW_CENTS = 500;
const STATUS: Record<BillingEntry["status"], { label: string; variant: "info" | "success" | "secondary" | "warning" }> = {
  pending: { label: "Pending", variant: "warning" },
  credited: { label: "Credited", variant: "success" },
  done: { label: "Done", variant: "secondary" },
  on_its_way: { label: "On its way", variant: "info" },
  sent: { label: "Sent", variant: "secondary" },
};

const noSubscribe = () => () => {};
/** Refunds the brand requested on campaign pages (this device): they're Pending here. */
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

export function BillingView({ bank, entries: base, today }: { bank: string; entries: BillingEntry[]; today: string }) {
  const refundsRaw = useSyncExternalStore(noSubscribe, readRequestedRefunds, () => "[]");
  const [withdrawals, setWithdrawals] = useTabState<{ id: string; at: string; cents: number }[]>("clippifi:billing:withdrawals", [], "device");
  const [open, setOpen] = useState(false);

  const pendingRefunds: BillingEntry[] = (JSON.parse(refundsRaw) as { id: string; title: string; cents: string }[]).map((r) => ({
    id: `refund-${r.id}`,
    kind: "refund",
    title: `Refund from ${r.title}`,
    at: today,
    amountCents: Number(r.cents),
    status: "pending",
  }));
  const mine: BillingEntry[] = withdrawals.map((w) => ({
    id: w.id,
    kind: "withdrawal",
    title: `Withdrawal to ${bank}`,
    at: w.at,
    amountCents: -w.cents,
    status: "on_its_way",
  }));
  const entries = [...pendingRefunds, ...mine, ...base];
  const creditCents = entries.filter((e) => e.status !== "pending").reduce((sum, e) => sum + e.amountCents, 0);
  const pendingCents = pendingRefunds.reduce((sum, e) => sum + e.amountCents, 0);

  return (
    <div className="flex flex-col gap-6">
      <MoneyHero
        label="Credit"
        amount={formatUSD(creditCents)}
        action={
          // Two equal buttons side by side on phones too (76.png), the money action on the right;
          // short labels so each fits half the width with room to breathe.
          <div className="grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto sm:gap-2">
            <Button variant="secondary" size="lg" disabled={creditCents < MIN_WITHDRAW_CENTS} onClick={() => setOpen(true)}>
              <Bank />
              Withdraw
            </Button>
            {creditCents > 0 ? (
              <Button variant="brand" size="lg" asChild>
                <Link href="/b/campaigns/new" aria-label="Use credit for a campaign">
                  <Plus />
                  <span className="sm:hidden">Use credit</span>
                  <span className="max-sm:hidden">Use for a campaign</span>
                </Link>
              </Button>
            ) : (
              <Button variant="brand" size="lg" disabled>
                <Plus />
                <span className="sm:hidden">Use credit</span>
                <span className="max-sm:hidden">Use for a campaign</span>
              </Button>
            )}
          </div>
        }
      >
        <StatTiles>
          <StatTile icon={<Timer />} label="Pending" value={pendingCents > 0 ? formatUSD(pendingCents) : "—"} hint={pendingCents > 0 ? "Refunds under review" : "No refunds waiting"} />
          {/* Phones have half the card per figure: the account ending is the figure, the bank under it. */}
          <StatTile icon={<Wallet />} label="Withdraws to" value={bank.slice(bank.indexOf("•"))} hint={bank.slice(0, bank.indexOf("•")).trim()} />
        </StatTiles>
      </MoneyHero>

      <section aria-labelledby="billing-list" className="flex flex-col gap-3">
        <h2 id="billing-list" className="text-subhead leading-6 font-semibold tracking-[-0.01em]">
          Credits and withdrawals
        </h2>
        {entries.length === 0 ? (
          <div className="rounded-card bg-card">
            <EmptyState icon={<Wallet />} title="No credit yet" description="When you end a campaign, its unspent budget comes here." />
          </div>
        ) : (
          <ul className="flex flex-col divide-y divide-hairline rounded-card bg-card px-4 sm:px-5">
            {entries.map((e) => (
              <li key={e.id} className="flex items-center gap-3 py-3.5">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-body font-semibold">{e.title}</span>
                  <span className="block text-caption text-muted-foreground tabular-nums">
                    {formatDate(new Date(e.at))}
                    {e.status === "pending" && " · after review, 5 business days"}
                    {e.status === "on_its_way" && " · 5 business days"}
                  </span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <span className={cn("text-body font-semibold tabular-nums", e.amountCents > 0 && "text-success")}>
                    {e.amountCents > 0 ? "+" : "−"}
                    {formatUSD(Math.abs(e.amountCents))}
                  </span>
                  <Badge variant={STATUS[e.status].variant}>{STATUS[e.status].label}</Badge>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-caption text-muted-foreground">
        Questions about a payment?{" "}
        <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-foreground underline-offset-4 hover:underline">
          Contact Clippifi
        </a>
      </p>

      {open && (
        <WithdrawDialog
          bank={bank}
          creditCents={creditCents}
          onClose={() => setOpen(false)}
          onWithdraw={(cents) => {
            setWithdrawals((list) => [{ id: `w-${Date.now()}`, at: today, cents }, ...list]);
            setOpen(false);
            toast.success(`${formatUSD(cents)} on its way to ${bank}`);
          }}
        />
      )}
    </div>
  );
}

function WithdrawDialog({ bank, creditCents, onClose, onWithdraw }: { bank: string; creditCents: number; onClose: () => void; onWithdraw: (cents: number) => void }) {
  // A half-typed amount survives leaving and coming back (State rule); cleared once sent.
  const [text, setText, clear] = useTabState("clippifi:billing:withdraw-amount", (creditCents / 100).toFixed(2));
  const cents = parseAmountCents(text);
  const error =
    cents === null
      ? "Enter an amount like 25 or 25.50."
      : cents < MIN_WITHDRAW_CENTS
        ? `The minimum is ${formatUSD(MIN_WITHDRAW_CENTS)}.`
        : cents > creditCents
          ? "That's more than your credit."
          : null;
  return (
    <ResponsiveDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title="Withdraw credit"
      description={`To ${bank}, the account you paid from. 5 business days.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={Boolean(error) || cents === null}
            onClick={() => {
              if (cents === null) return;
              clear();
              onWithdraw(cents);
            }}
          >
            Withdraw {cents !== null && !error ? formatUSD(cents) : ""}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-2">
        <label htmlFor="billing-withdraw-amount" className="text-small font-semibold">
          Amount in USD
        </label>
        <div className="relative">
          <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[1.25rem] font-semibold text-muted-foreground">$</span>
          <Input
            id="billing-withdraw-amount"
            inputMode="decimal"
            autoComplete="off"
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby="billing-withdraw-error"
            className="h-14 rounded-inner border-hairline bg-transparent pr-20 pl-9 text-[1.375rem] font-semibold tabular-nums md:text-[1.375rem] dark:bg-transparent"
          />
          <Button variant="secondary" size="sm" onClick={() => setText((creditCents / 100).toFixed(2))} className="absolute top-1/2 right-2.5 -translate-y-1/2">
            Max
          </Button>
        </div>
        {/* Space kept for the error, so nothing jumps when it appears. */}
        <p id="billing-withdraw-error" className="min-h-5 text-caption text-destructive">
          {error}
        </p>
      </div>
    </ResponsiveDialog>
  );
}
