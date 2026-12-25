"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { EmptyState } from "@/components/app/empty-state";
import { ResponsiveDialog } from "@/components/app/responsive-dialog";
import { Progress } from "@/components/animate-ui/components/radix/progress";
import { CheckCircle, Spinner } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useTabState } from "@/hooks/use-tab-state";
import { formatDay, formatNGN, formatUSD } from "@/lib/format";
import type { PayoutAccount } from "@/lib/sample-data";
import { SUPPORT_EMAIL } from "@/lib/site";
import {
  DAILY_LIMIT_CENTS,
  MIN_WITHDRAWAL_CENTS,
  parseAmountCents,
  quoteIsFresh,
  sameOwner,
  sampleQuote,
  withdrawBlock,
  type Quote,
  type WithdrawBlock,
} from "@/lib/withdraw";

// Withdraw (private-docs/docs/designs/first-withdrawal.md): everything in USD. The first time, the
// same popup asks for the identity check (the KYC service's widget) and the bank once; after that
// it's the amount and one button. Naira appears once, as the payment partner's quote.

type Panel = "amount" | "details" | "bank" | "sent";
const ORDER: Panel[] = ["amount", "details", "bank", "sent"];

/** Saved setup (SAMPLE: on this device until the engine stores it, E5). BVN and NIN never live in the browser. */
export type PayoutSetup = { identity: boolean; bank: { bank: string; last4: string; accountName: string } | null };

/** The creator's identity check and bank, shared by Earnings and Withdraw. `?first=1` keeps a separate first-timer sample. */
export function usePayoutSetup(identityVerified: boolean, account: PayoutAccount | null, first = false) {
  return useTabState<PayoutSetup>(
    first ? "clippifi:payout:setup:first" : "clippifi:payout:setup",
    { identity: identityVerified, bank: account ? { bank: account.bank, last4: account.last4, accountName: account.accountName } : null },
    "device",
  );
}

function blockLine(block: WithdrawBlock): string {
  switch (block.reason) {
    case "account_waiting":
      return `Your new bank account opens ${formatDay(block.until, "UTC")}.`;
    case "below_minimum":
      return `The minimum is ${formatUSD(MIN_WITHDRAWAL_CENTS)}.`;
    case "over_balance":
      return "That's more than you have.";
    case "over_daily_limit":
      return block.leftCents === DAILY_LIMIT_CENTS
        ? `You can withdraw up to ${formatUSD(DAILY_LIMIT_CENTS)} a day.`
        : `You can withdraw up to ${formatUSD(DAILY_LIMIT_CENTS)} a day. ${formatUSD(block.leftCents)} left today.`;
  }
}

const fieldClass = "h-11 w-full rounded-inner border-separator bg-transparent px-3.5 text-body dark:bg-transparent";

export function WithdrawSheet({
  open,
  onOpenChange,
  availableCents,
  withdrawnTodayCents,
  identityVerified,
  account,
  verifiedName,
  banks,
  ngnPerUsd,
  feeNaira,
  now,
  first = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  availableCents: number;
  withdrawnTodayCents: number;
  identityVerified: boolean;
  account: PayoutAccount | null;
  verifiedName: string;
  banks: string[];
  ngnPerUsd: number;
  feeNaira: number;
  now: Date;
  first?: boolean;
}) {
  const reduce = useReducedMotion();
  const [setup, setSetup] = usePayoutSetup(identityVerified, account, first);
  // Kept in the tab, so leaving halfway or a reload doesn't lose the amount or the step.
  const [panel, setPanel] = useTabState<Panel>("clippifi:withdraw:panel", "amount");
  const [text, setText] = useTabState("clippifi:withdraw:amount", (availableCents / 100).toFixed(2));
  const [direction, setDirection] = useState(1);
  const [sent, setSent] = useState<{ amountCents: number; naira: number; to: string } | null>(null);
  // Whether this run includes the identity step, so the step bar reads "1 of 2", "2 of 2" (or nothing).
  const [twoSteps, setTwoSteps] = useState(!setup.identity);
  const [checking, setChecking] = useState(false);
  // SAMPLE: a stand-in for the KYC service's widget, which runs its own screens and tells our server.
  const startCheck = () => {
    setChecking(true);
    setTimeout(() => {
      setSetup((s) => ({ ...s, identity: true }));
      setChecking(false);
      go("bank");
    }, 1500);
  };

  const amountCents = parseAmountCents(text);
  const block = amountCents === null ? null : withdrawBlock({ amountCents, availableCents, withdrawnTodayCents, account, now });
  const amountOk = amountCents !== null && amountCents > 0 && block === null;
  const needsSetup = !setup.identity || !setup.bank;

  const go = (next: Panel) => {
    setDirection(ORDER.indexOf(next) >= ORDER.indexOf(panel) ? 1 : -1);
    setPanel(next);
  };
  const close = (next: boolean) => {
    onOpenChange(next);
    if (!next && panel === "sent") {
      setPanel("amount");
      setText((availableCents / 100).toFixed(2));
      setSent(null);
    }
  };
  const afterAmount = () => {
    setTwoSteps(!setup.identity);
    go(!setup.identity ? "details" : "bank");
  };

  // A reload on the "sent" panel has nothing to show: start again.
  const current: Panel = panel === "sent" && !sent ? "amount" : panel;
  const titles: Record<Panel, string> = { amount: "Withdraw", details: "Your details", bank: "Your bank", sent: "Withdrawal sent" };
  const stepOf = current === "details" ? 1 : 2;

  // The returning creator's popup: the amount, where it goes, and the quote.
  const quick = useQuote({ enabled: open && current === "amount" && !needsSetup && amountOk, amountCents, ngnPerUsd, feeNaira });

  const body = (() => {
    switch (current) {
      case "amount":
        return (
          <AmountPanel
            text={text}
            onText={setText}
            availableCents={availableCents}
            amountCents={amountCents}
            block={block}
            firstTime={needsSetup}
            summary={
              !needsSetup && setup.bank && amountOk ? <Summary to={`${setup.bank.bank} •••• ${setup.bank.last4}`} quote={quick} /> : null
            }
          />
        );
      case "details":
        return <DetailsPanel checking={checking} />;
      case "bank":
        return null; // rendered below, it owns its footer
      case "sent":
        return sent ? (
          <EmptyState
            icon={<CheckCircle />}
            title={`${formatUSD(sent.amountCents)} is on its way`}
            description={`${formatNGN(sent.naira)} to ${sent.to}. Usually arrives in minutes.`}
            className="py-4"
            action={<Button onClick={() => close(false)}>Done</Button>}
          />
        ) : null;
    }
  })();

  const footer =
    current === "amount" ? (
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={() => close(false)}>
          Cancel
        </Button>
        {needsSetup ? (
          <Button disabled={!amountOk} onClick={afterAmount}>
            Continue
          </Button>
        ) : (
          <SendButton
            amountCents={amountCents}
            disabled={!amountOk || quick.state !== "ready"}
            quote={quick}
            onSent={(q) => {
              setSent({ amountCents: q.amountCents, naira: q.naira, to: `${setup.bank!.bank} •••• ${setup.bank!.last4}` });
              go("sent");
            }}
          />
        )}
      </div>
    ) : current === "details" ? (
      <div className="flex justify-end gap-2">
        <Button variant="secondary" disabled={checking} onClick={() => go("amount")}>
          Back
        </Button>
        <Button autoFocus disabled={checking} onClick={startCheck}>
          Start check
        </Button>
      </div>
    ) : undefined;

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={close}
      title={titles[current]}
      description={current === "amount" ? `${formatUSD(availableCents)} available` : undefined}
      footer={footer}
    >
      {twoSteps && (current === "details" || current === "bank") && (
        <div className="flex items-center gap-3">
          <Progress value={stepOf * 50} aria-label={`Step ${stepOf} of 2`} className="h-1.5" />
          <span className="shrink-0 text-caption text-muted tabular-nums">{stepOf} of 2</span>
        </div>
      )}
      <AnimatePresence mode="popLayout" initial={false} custom={direction}>
        <motion.div
          key={current}
          custom={direction}
          initial={reduce ? false : { x: direction * 24, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={reduce ? { opacity: 0 } : { x: direction * -24, opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col gap-4"
        >
          {current === "bank" && amountCents !== null ? (
            <BankPanel
              banks={banks}
              verifiedName={verifiedName}
              amountCents={amountCents}
              ngnPerUsd={ngnPerUsd}
              feeNaira={feeNaira}
              onBack={() => go("amount")}
              onSent={(q, bank) => {
                setSetup((s) => ({ ...s, bank }));
                setSent({ amountCents: q.amountCents, naira: q.naira, to: `${bank.bank} •••• ${bank.last4}` });
                go("sent");
              }}
            />
          ) : (
            body
          )}
        </motion.div>
      </AnimatePresence>
    </ResponsiveDialog>
  );
}

function AmountPanel({
  text,
  onText,
  availableCents,
  amountCents,
  block,
  firstTime,
  summary,
}: {
  text: string;
  onText: (t: string) => void;
  availableCents: number;
  amountCents: number | null;
  block: WithdrawBlock | null;
  firstTime: boolean;
  summary: React.ReactNode;
}) {
  const problem = amountCents === null ? "Enter an amount like 25 or 25.50." : block ? blockLine(block) : null;
  return (
    <>
      <div className="flex flex-col gap-2">
        <label htmlFor="withdraw-amount" className="text-small font-medium">
          Amount
        </label>
        <div className="relative">
          <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-subhead font-semibold text-muted">$</span>
          <Input
            id="withdraw-amount"
            inputMode="decimal"
            autoComplete="off"
            autoFocus
            value={text}
            onChange={(e) => onText(e.target.value)}
            aria-invalid={Boolean(problem) || undefined}
            aria-describedby="withdraw-amount-note"
            className="h-14 rounded-inner border-separator bg-transparent pr-20 pl-9 text-stat font-semibold tabular-nums md:text-stat dark:bg-transparent"
          />
          <Button variant="secondary" size="sm" onClick={() => onText((availableCents / 100).toFixed(2))} className="absolute top-1/2 right-2.5 -translate-y-1/2">
            Max
          </Button>
        </div>
        {/* Space kept for the one line, so nothing jumps. */}
        <p id="withdraw-amount-note" aria-live="polite" className={problem ? "min-h-[1.125rem] text-caption text-pretty text-danger" : "min-h-[1.125rem] text-caption text-pretty text-muted"}>
          {problem ?? (firstTime ? "First time? We'll ask for your BVN and bank once." : "")}
        </p>
      </div>
      {summary}
    </>
  );
}

type QuoteState = { state: "idle" | "loading" | "error" | "ready"; quote: Quote | null; updated: boolean; retry: () => void; requote: () => Promise<Quote | null> };

/**
 * The payment partner's quote for this amount. SAMPLE: answers after a short wait; a quote older
 * than five minutes comes back a little different, like a real moved rate. Never sends on an old one.
 */
function useQuote({ enabled, amountCents, ngnPerUsd, feeNaira }: { enabled: boolean; amountCents: number | null; ngnPerUsd: number; feeNaira: number }): QuoteState {
  const [attempt, setAttempt] = useState(0);
  const want = enabled && amountCents !== null ? `${amountCents}:${attempt}` : null;
  // Each answer is kept with the request it belongs to, so a changed amount shows "Getting the rate…" again.
  const [loaded, setLoaded] = useState<{ key: string; quote: Quote; updated: boolean } | null>(null);
  const rate = useRef(ngnPerUsd);

  useEffect(() => {
    if (want === null || amountCents === null) return;
    const timer = setTimeout(() => setLoaded({ key: want, quote: sampleQuote(amountCents, rate.current, feeNaira, Date.now()), updated: false }), 500);
    return () => clearTimeout(timer);
  }, [want, amountCents, feeNaira]);

  const mine = loaded && loaded.key === want ? loaded : null;
  const quote = mine?.quote ?? null;

  const requote = async () => {
    if (amountCents === null || want === null) return null;
    if (quote && quoteIsFresh(quote, amountCents, Date.now())) return quote;
    rate.current = Math.round(rate.current * 0.997 * 100) / 100;
    const next = sampleQuote(amountCents, rate.current, feeNaira, Date.now());
    setLoaded({ key: want, quote: next, updated: quote !== null && next.naira !== quote.naira });
    return next;
  };

  return {
    state: want === null ? "idle" : mine ? "ready" : "loading",
    quote,
    updated: mine?.updated ?? false,
    retry: () => setAttempt((a) => a + 1),
    requote,
  };
}

function Summary({ to, quote }: { to: string; quote: QuoteState }) {
  return (
    <div className="flex flex-col gap-1.5">
      <dl className="divide-y divide-separator rounded-inner bg-surface-secondary text-small">
        <div className="flex items-baseline justify-between gap-3 px-3.5 py-2.5">
          <dt className="text-muted">To</dt>
          <dd className="truncate">{to}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3 px-3.5 py-2.5">
          <dt className="text-muted">Arrives</dt>
          <dd>Usually in minutes</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3 px-3.5 py-2.5">
          <dt className="text-muted">Transfer fee</dt>
          <dd className="tabular-nums">{quote.quote ? formatNGN(quote.quote.feeNaira) : "—"}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3 px-3.5 py-3" aria-live="polite">
          <dt className="text-muted">You get</dt>
          <dd className="text-subhead font-semibold tabular-nums">
            {quote.state === "ready" && quote.quote ? (
              formatNGN(quote.quote.naira)
            ) : quote.state === "error" ? (
              <button type="button" onClick={quote.retry} className="text-small font-medium text-danger hover:text-danger/75 transition-colors">
                Couldn&apos;t get the rate. Try again.
              </button>
            ) : (
              <span className="flex items-center gap-1.5 text-small font-normal text-muted">
                <Spinner className="size-3.5 animate-spin" /> Getting the rate…
              </span>
            )}
          </dd>
        </div>
      </dl>
      <p className="px-0.5 text-fine leading-4 text-pretty text-muted" aria-live="polite">
        {quote.updated ? (
          <span className="font-medium text-foreground">Rate updated. </span>
        ) : null}
        Exact naira is fixed when you press Withdraw.
      </p>
    </div>
  );
}

/** Re-quotes on press: same naira sends at once; a moved rate updates the line and waits for another press. */
function SendButton({ amountCents, disabled, quote, onSent }: { amountCents: number | null; disabled: boolean; quote: QuoteState; onSent: (q: Quote) => void }) {
  const [sending, setSending] = useState(false);
  const press = async () => {
    if (sending || amountCents === null) return;
    const shown = quote.quote;
    const fresh = await quote.requote();
    if (!fresh) return;
    if (!shown || fresh.naira !== shown.naira) return; // she sees the new amount first
    setSending(true);
    // SAMPLE: the payout is local until the engine sends real ones (E5).
    setTimeout(() => {
      setSending(false);
      onSent(fresh);
    }, 900);
  };
  return (
    <Button variant="brand" disabled={disabled || sending} onClick={press}>
        {sending ? (
          <>
            <Spinner className="animate-spin" /> Sending…
          </>
        ) : (
          `Withdraw ${amountCents ? formatUSD(amountCents) : ""}`
        )}
    </Button>
  );
}

/**
 * Where the KYC service's own widget (Dojah, Smile ID, Prembly or Youverify, not chosen yet) opens.
 * The real one runs its own screens for BVN, NIN and a selfie, then tells our server.
 */
function DetailsPanel({ checking }: { checking: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-body leading-[1.375rem] text-muted">
        Our ID partner checks your BVN, NIN and a selfie, once.
      </p>
      <p className="flex min-h-6 items-center gap-2 text-small text-muted" aria-live="polite">
        {checking && (
          <>
            <Spinner className="size-4 animate-spin" /> Checking your details…
          </>
        )}
      </p>
      <p className="text-fine leading-4 text-muted">Kept safe. Only shared with our payment partner to send your money.</p>
    </div>
  );
}

function BankPanel({
  banks,
  verifiedName,
  amountCents,
  ngnPerUsd,
  feeNaira,
  onBack,
  onSent,
}: {
  banks: string[];
  verifiedName: string;
  amountCents: number;
  ngnPerUsd: number;
  feeNaira: number;
  onBack: () => void;
  onSent: (q: Quote, bank: { bank: string; last4: string; accountName: string }) => void;
}) {
  // Kept in the tab, so finding the account number in another app doesn't empty the form.
  const [bank, setBank] = useTabState("clippifi:payout:bank", "");
  const [number, setNumber] = useTabState("clippifi:payout:number", "");
  const [lookup, setLookup] = useState<{ key: string; name: string } | null>(null);
  const key = `${bank}:${number}`;
  const complete = bank !== "" && /^\d{10}$/.test(number);
  const name = complete && lookup?.key === key ? lookup.name : null;
  const own = name !== null && sameOwner(name, verifiedName);

  // SAMPLE: a stand-in for the bank's name lookup (Yellow Card "Resolve Bank Account") until the engine exists (E5).
  // Numbers starting with 9 come back in someone else's name, to show that case.
  useEffect(() => {
    if (!complete) return;
    const timer = setTimeout(() => setLookup({ key, name: number.startsWith("9") ? "EMEKA OKAFOR" : verifiedName.toUpperCase() }), 700);
    return () => clearTimeout(timer);
  }, [complete, key, number, verifiedName]);

  const quote = useQuote({ enabled: own, amountCents, ngnPerUsd, feeNaira });

  return (
    <>
      <div className="flex flex-col gap-2">
        <label className="text-small font-medium" htmlFor="withdraw-bank">
          Bank
        </label>
        <Select value={bank} onValueChange={setBank}>
          <SelectTrigger id="withdraw-bank" className={`${fieldClass} data-[size=default]:h-11`} aria-label="Bank">
            <SelectValue placeholder="Choose your bank" />
          </SelectTrigger>
          <SelectContent className="max-h-72">
            {banks.map((b) => (
              <SelectItem key={b} value={b}>
                {b}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="withdraw-number" className="text-small font-medium">
          Account number
        </label>
        <Input
          id="withdraw-number"
          inputMode="numeric"
          autoComplete="off"
          maxLength={10}
          placeholder="10 digits"
          value={number}
          onChange={(e) => setNumber(e.target.value.replace(/\D/g, ""))}
          className={`${fieldClass} tracking-wide tabular-nums`}
        />
        {/* The bank's name for the account, or why it can't be used. Space kept so nothing jumps. */}
        <div className="min-h-6" aria-live="polite">
          {!complete && <p className="text-caption text-muted">Use an account in your name.</p>}
          {complete && !name && (
            <p className="flex items-center gap-2 text-small text-muted">
              <Spinner className="size-4 animate-spin" /> Checking…
            </p>
          )}
          {name && own && (
            <p className="flex items-center gap-2 text-small font-medium">
              <CheckCircle className="size-4 shrink-0 text-success-soft-foreground" />
              <span className="truncate">{name}</span>
            </p>
          )}
          {name && !own && (
            <p className="text-small text-danger">
              Use a bank account in your name.{" "}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-muted hover:text-foreground transition-colors">
                Contact Clippifi
              </a>
            </p>
          )}
        </div>
      </div>

      {own && <Summary to={`${bank} •••• ${number.slice(-4)}`} quote={quote} />}

      <div className="flex justify-end gap-2 pb-4 md:pb-0">
        <Button variant="secondary" onClick={onBack}>
          Back
        </Button>
        <SendButton
          amountCents={amountCents}
          disabled={!own || quote.state !== "ready"}
          quote={quote}
          onSent={(q) => {
            onSent(q, { bank, last4: number.slice(-4), accountName: name! });
            setBank("");
            setNumber("");
          }}
        />
      </div>
    </>
  );
}
