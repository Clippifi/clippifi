"use client";

import { parseAsArrayOf, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { IconTile } from "@/components/app/icon-tile";
import { DateRangePicker } from "@/components/app/date-range-picker";
import { FILTER_GAP } from "@/components/app/page-header";
import { LoadingButton, LoadingImage, LoadingText } from "@/components/app/loadable";
import { MoneyHero } from "@/components/app/money-hero";
import { DOLLARS, StatTile, StatTiles } from "@/components/app/stat-tile";
import { usePayoutSetup, WithdrawSheet, type PayoutSetup } from "@/components/app/withdraw-sheet";
import { Bank, Calendar, CheckCircle, ChevronRight, ErrorCircle, Play, Timer, Wallet } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate, formatDay, formatNGN, formatUSD } from "@/lib/format";
import type { Clip, EarningRound, PayoutAccount, Withdrawal } from "@/lib/sample-data";
import { getSampleCampaign } from "@/lib/sample-data";
import { creatorAnalytics } from "@/lib/creator-analytics";
import { dayKey, type RangePreset } from "@/lib/date-range";
import { inRange, rangeDays, rangeParams } from "@/lib/range-params";
import { cn } from "@/lib/utils";

export type EarningsTab = "unlocking" | "withdrawals";
const STEPS = ["unlocking", "on-the-way", "paid"] as const;
type Step = (typeof STEPS)[number];
/** Money is yellow (DESIGN.md: colours carry meaning). */
const MONEY = "text-brand-800 dark:text-viz-money";

const day = (d: Date) => formatDay(d, "UTC");
// "8 Nov": short dates for round ranges.
const short = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

export function EarningsView({
  summary,
  clips,
  rounds,
  withdrawals,
  account,
  withdrawnTodayCents,
  identityVerified,
  verifiedName,
  banks,
  ngnPerUsd,
  feeNaira,
  now,
  first = false,
  initialTab = "unlocking",
}: {
  summary: { lifetimeCents: number; availableCents: number; pendingCents: number; inTransitCents: number; nextUnlock: { amountCents: number; on: Date } };
  clips: Clip[];
  rounds: EarningRound[];
  withdrawals: Withdrawal[];
  account: PayoutAccount | null;
  withdrawnTodayCents: number;
  identityVerified: boolean;
  verifiedName: string;
  banks: string[];
  ngnPerUsd: number;
  feeNaira: number;
  now: Date;
  /** SAMPLE: ?first=1 shows a creator who has never withdrawn. */
  first?: boolean;
  initialTab?: EarningsTab;
}) {
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [setup] = usePayoutSetup(identityVerified, account, first);
  // What's open and which dates live in the web address, so Back and reload keep them.
  // ?tab=withdrawals (links from emails) opens straight onto Paid.
  const [{ open, ...dates }, setView] = useQueryStates(
    { open: parseAsArrayOf(parseAsStringLiteral(STEPS)).withDefault(initialTab === "withdrawals" ? ["paid"] : ["unlocking"]), ...rangeParams("all") },
    { history: "replace" },
  );
  const setDates = (d: { range: RangePreset | null; from: string | null; to: string | null }) => setView(d);
  const toggle = (step: Step) => setView({ open: open.includes(step) ? open.filter((x) => x !== step) : [...open, step] });
  const today = dayKey(now);
  const span = rangeDays(dates, today);
  // Earned in a period: approved clips, the same day-by-day numbers as Analytics.
  const earnedIn = (range: RangePreset) => creatorAnalytics(clips, { range, from: null, to: null, platforms: null }, today).summary.earnedCents;

  // Clips with money still to come first, soonest unlock first.
  const byClip = clips
    .map((clip) => ({ clip, rounds: rounds.filter((r) => r.clipId === clip.id).sort((a, b) => a.index - b.index) }))
    .filter((c) => c.rounds.length > 0)
    .sort((a, b) => {
      const next = (x: typeof a) => Math.min(...x.rounds.filter((r) => r.state !== "settled").map((r) => r.availableOn.getTime()), Infinity);
      return next(a) - next(b);
    });

  const unlocking = byClip
    .map((c) => ({ ...c, rounds: c.rounds.filter((r) => r.state !== "settled" && inRange(dayKey(r.startsAt), span)) }))
    .filter((c) => c.rounds.length > 0);
  const unlockingCents = unlocking.reduce((t, c) => t + c.rounds.reduce((u, r) => u + r.amountCents, 0), 0);
  const inDates = withdrawals.filter((w) => inRange(dayKey(w.requestedAt), span));
  const onTheWay = inDates.filter((w) => w.status === "requested" || w.status === "sent");
  // A failed withdrawal is back in the balance: not on its way anywhere, so it sits above the steps.
  const failed = inDates.filter((w) => w.status === "failed");
  const paid = inDates.filter((w) => w.status === "paid");
  const sum = (list: Withdrawal[]) => list.reduce((t, w) => t + w.amountCents, 0);

  return (
    <div className="flex flex-col gap-6">
      <MoneyHero
        label="Available to withdraw"
        cents={summary.availableCents}
        action={
          <Button variant="brand" size="lg" onClick={() => setWithdrawOpen(true)} className="w-full sm:w-auto">
            <Wallet />
            Withdraw
          </Button>
        }
      >
        {/* What you earned lately (approved clips): all money, so all money yellow. */}
        <StatTiles>
          <StatTile backdrop={<Timer />} backdropColor={MONEY} label="Today" value={earnedIn("today") / 100} format={DOLLARS} />
          <StatTile backdrop={<Calendar />} backdropColor={MONEY} label="This week" value={earnedIn("7d") / 100} format={DOLLARS} />
          <StatTile backdrop={<Calendar />} backdropColor={MONEY} label="This month" value={earnedIn("this-month") / 100} format={DOLLARS} />
          <StatTile backdrop={<Wallet />} backdropColor={MONEY} label="Lifetime" value={summary.lifetimeCents / 100} format={DOLLARS} />
        </StatTiles>
      </MoneyHero>


      {/* Where your money is, in order: still unlocking, on its way to your bank, paid. The dates
          above the steps filter what they list (rounds by start, withdrawals by request). */}
      <section aria-label="Your money" className={cn("flex flex-col", FILTER_GAP)}>
        <div className="flex justify-end">
          <DateRangePicker compare={false} today={today} value={{ ...dates, compare: "off" }} onChange={(v) => setDates({ range: v.range === "all" ? null : v.range, from: v.range === "custom" ? v.from : null, to: v.range === "custom" ? v.to : null })} />
        </div>
        {failed.length > 0 && <WithdrawalList withdrawals={failed} />}
        <ol className="flex flex-col">
          <TimelineStep
            label="Unlocking"
            count={unlocking.length}
            totalLabel="Still counting"
            totalCents={unlockingCents}
            open={open.includes("unlocking")}
            onToggle={() => toggle("unlocking")}
          >
            {unlocking.length === 0 ? (
              <Quiet>Nothing unlocking in these dates.</Quiet>
            ) : (
              <>
                <LoadingText as="p" className="text-small text-muted">
                  Each clip pays in 7-day rounds. A round unlocks 3 days after it ends.
                </LoadingText>
                <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  {unlocking.map(({ clip, rounds: clipRounds }) => (
                    <li key={clip.id} className="min-w-0">
                      <ClipRounds clip={clip} rounds={clipRounds} now={now} />
                    </li>
                  ))}
                </ul>
              </>
            )}
          </TimelineStep>
          <TimelineStep label="On the way" count={onTheWay.length} totalLabel="Total" totalCents={sum(onTheWay)} open={open.includes("on-the-way")} onToggle={() => toggle("on-the-way")}>
            {onTheWay.length === 0 ? <Quiet>Nothing on its way.</Quiet> : <WithdrawalList withdrawals={onTheWay} />}
          </TimelineStep>
          <TimelineStep label="Paid" count={paid.length} totalLabel="Total" totalCents={sum(paid)} open={open.includes("paid")} onToggle={() => toggle("paid")} last>
            {paid.length === 0 ? <Quiet>No payouts in these dates.</Quiet> : <WithdrawalList withdrawals={paid} />}
          </TimelineStep>
        </ol>
        <PayoutAccountCard account={account} bank={setup.bank} now={now} />
      </section>

      <WithdrawSheet
        open={withdrawOpen}
        onOpenChange={setWithdrawOpen}
        availableCents={summary.availableCents}
        withdrawnTodayCents={withdrawnTodayCents}
        identityVerified={identityVerified}
        account={account}
        verifiedName={verifiedName}
        banks={banks}
        ngnPerUsd={ngnPerUsd}
        feeNaira={feeNaira}
        now={now}
        first={first}
      />
    </div>
  );
}

function RoundState({ round, now }: { round: EarningRound; now: Date }) {
  if (round.state === "settled") {
    return (
      <Badge variant="success">
        <CheckCircle /> Available
      </Badge>
    );
  }
  if (round.state === "waiting") {
    return (
      <Badge variant="warning">
        <Timer /> {round.blockedReason ?? "Waiting"}
      </Badge>
    );
  }
  if (round.state === "reversed") {
    return (
      <Badge variant="destructive">
        <ErrorCircle /> Reversed
      </Badge>
    );
  }
  const counting = round.state === "accruing" && round.endsAt.getTime() > now.getTime();
  return (
    <Badge variant={counting ? "info" : "secondary"}>
      <Timer /> {counting ? "Counting" : "Unlocking"} · {day(round.availableOn)}
    </Badge>
  );
}

function ClipRounds({ clip, rounds, now }: { clip: Clip; rounds: EarningRound[]; now: Date }) {
  const campaign = getSampleCampaign(clip.campaignId);
  return (
    <div className="flex h-full flex-col gap-3 rounded-card bg-surface p-4">
      <div className="flex items-center gap-3">
        <LoadingImage className="shrink-0 rounded-thumb">
          <span
            className="flex aspect-[3/4] w-11 shrink-0 items-center justify-center rounded-thumb text-white"
            style={{ backgroundImage: `linear-gradient(160deg, hsl(${clip.coverHue} 55% 45%), hsl(${clip.coverHue + 40} 60% 20%))` }}
          >
            <Play className="size-4" />
          </span>
        </LoadingImage>
        <div className="min-w-0 flex-1">
          <LoadingText as="p" className="truncate text-body font-medium">
            {clip.title}
          </LoadingText>
          <LoadingText as="p" className="truncate text-caption text-muted">
            {campaign?.brand.name}
          </LoadingText>
        </div>
      </div>
      <ol className="divide-y divide-separator rounded-inner bg-surface shadow-surface">
        {rounds.map((round) => (
          <li
            key={round.id}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 px-3 py-2.5 sm:grid-cols-[minmax(0,1fr)_auto_auto]"
          >
            <LoadingText className="min-w-0 text-caption text-muted tabular-nums">
              <span className="font-medium text-foreground">Round {round.index}</span> · {short(round.startsAt)} – {short(round.endsAt)}
            </LoadingText>
            <LoadingText
              className={cn(
                "col-start-2 row-start-1 text-right text-body font-semibold tabular-nums sm:col-start-3 sm:w-20",
                round.state === "reversed" && "text-muted line-through",
              )}
            >
              {formatUSD(round.amountCents)}
            </LoadingText>
            {/* Phones: the state sits on its own line under the dates. */}
            <span className="col-span-2 sm:col-span-1 sm:col-start-2 sm:row-start-1">
              <LoadingButton>
                <RoundState round={round} now={now} />
              </LoadingButton>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

const WITHDRAWAL_STATUS = {
  requested: { label: "Processing", variant: "secondary" },
  sent: { label: "On its way", variant: "info" },
  paid: { label: "Paid", variant: "success" },
  failed: { label: "Failed", variant: "destructive" },
} as const;

/**
 * One step of the money timeline: a dot on the line, its name and count, the total on the right, and
 * what's in it when open (the whole header is the toggle).
 */
function TimelineStep({
  label,
  count,
  totalLabel,
  totalCents,
  open,
  onToggle,
  last,
  children,
}: {
  label: string;
  count: number;
  totalLabel: string;
  totalCents: number;
  open: boolean;
  onToggle: () => void;
  last?: boolean;
  children: React.ReactNode;
}) {
  return (
    <li className="relative flex gap-3">
      {/* The line joining the steps, through their dots. */}
      <span aria-hidden className="flex w-3 shrink-0 flex-col items-center pt-4">
        <span className="size-2.5 shrink-0 rounded-full bg-foreground" />
        {!last && <span className="w-px flex-1 bg-separator" />}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-3 pb-5">
        <button type="button" onClick={onToggle} aria-expanded={open} className="flex min-h-11 w-full items-center gap-2 rounded-inner text-left outline-none focus-visible:ring-2 focus-visible:ring-focus/50">
          <LoadingText className="text-body font-semibold">{label}</LoadingText>
          <LoadingText className="text-body text-muted tabular-nums">({count})</LoadingText>
          <ChevronRight className={cn("size-4 text-muted transition-transform", open && "rotate-90")} />
          <LoadingText className="ml-auto text-small text-muted tabular-nums">
            {totalLabel}: <span className="font-semibold text-foreground">{formatUSD(totalCents)}</span>
          </LoadingText>
        </button>
        {open && children}
      </div>
    </li>
  );
}

function Quiet({ children }: { children: React.ReactNode }) {
  return <p className="rounded-card bg-surface px-4 py-6 text-center text-small text-muted">{children}</p>;
}

/** Withdrawals as rows: amount, naira and date, their state, and Try again on a failed one. */
function WithdrawalList({ withdrawals }: { withdrawals: Withdrawal[] }) {
  return (
        <ul className="divide-y divide-separator rounded-card bg-surface">
          {withdrawals.map((w) => {
            const status = WITHDRAWAL_STATUS[w.status];
            return (
              <li key={w.id} className="flex flex-col gap-2 px-3.5 py-3">
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-body font-semibold tabular-nums">{formatUSD(w.amountCents)}</p>
                    <p className="text-caption text-muted tabular-nums">
                      {formatNGN(w.naira)} · {formatDate(w.requestedAt, "UTC")}
                    </p>
                  </div>
                  <Badge variant={status.variant}>{status.label}</Badge>
                </div>
                {w.status === "failed" && (
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-caption leading-[1.125rem] text-muted">{w.failureReason}</p>
                    {/* SAMPLE: retries arrive with the engine (E5). */}
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => toast("Sample screen", { description: "Retries arrive with the engine." })}
                      className="shrink-0"
                    >
                      Try again
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
  );
}

function PayoutAccountCard({ account, bank, now }: { account: PayoutAccount | null; bank: PayoutSetup["bank"]; now: Date }) {
  // Only an account the creator switched to waits; the first one is ready at once.
  const waiting = account && bank?.last4 === account.last4 && account.withdrawalsFrom.getTime() > now.getTime();
  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-card bg-surface p-4">
      <h2 className="text-subhead leading-6 font-semibold ">Payout account</h2>
      {bank ? (
        <Link
          href="/c/earnings/payout-account"
          className="group flex items-center gap-3 rounded-inner bg-surface shadow-surface p-3 transition-colors hover:bg-default/50"
        >
          <IconTile tone="muted" size="sm">
            <Bank />
          </IconTile>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-body font-medium">
              {bank.bank} •••• {bank.last4}
            </span>
            <span className="block truncate text-caption text-muted">{bank.accountName}</span>
          </span>
          {waiting && account && <Badge variant="info">From {day(account.withdrawalsFrom)}</Badge>}
          <ChevronRight className="size-4 shrink-0 text-muted transition-colors group-hover:text-foreground" />
        </Link>
      ) : (
        <p className="text-small text-muted">You&apos;ll add your bank the first time you withdraw.</p>
      )}
      <p className="text-caption leading-[1.125rem] text-muted">Nigerian banks for now.</p>
    </section>
  );
}
