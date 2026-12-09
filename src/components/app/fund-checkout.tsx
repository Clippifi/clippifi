"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { CampaignBanner } from "@/components/app/campaign-banner";
import { TikTokIcon } from "@/components/app/platform-icons";
import { CheckCircle, Lock, Spinner, Timer, Warning } from "@/components/icons";
import Logo from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/animate-ui/components/radix/switch";
import { useBrandCredit } from "@/hooks/use-brand-credit";
import { useTabState } from "@/hooks/use-tab-state";
import { SAMPLE_NOW } from "@/lib/sample-data";
import { fundTotals, MIN_CAMPAIGN_BUDGET_CENTS } from "@/lib/brand-math";
import { draftBanner, draftTerms, EMPTY_DRAFT, estimateViews, minBudgetCentsFor, parseDrafts, readDraftsRaw, storeDraft, type CampaignDraft } from "@/lib/campaign-draft";
import { formatCompact, formatRate, formatUSD } from "@/lib/format";
import { cn } from "@/lib/utils";
import { parseAmountCents } from "@/lib/withdraw";

export type FundCampaign = {
  id: string;
  title: string;
  banner: { from: string; to: string; image?: string };
  rateCents: number;
  /** The budget it has now: 0 for a campaign that has never been funded. */
  budgetCents: number;
};

/** idle → opening (the gateway's window) → confirming (our server checks) → paid; or pending (a transfer on its way) or failed. */
export type FundStatus = "idle" | "opening" | "confirming" | "pending" | "paid" | "failed";

const QUICK_ADD = [200, 500, 1_000, 5_000];
const MIN_LABEL = "$" + MIN_CAMPAIGN_BUDGET_CENTS / 100;
const SLIDER_MAX_DOLLARS = 25_000;
const dollars = (cents: number) => (cents / 100).toLocaleString("en-US", { maximumFractionDigits: 2 });

const noSubscribe = () => () => {};
function draftCampaign(raw: string | null | undefined, draftId: string | undefined): { campaign: FundCampaign; minCents: number } | null {
  const saved = draftId ? parseDrafts(raw)[draftId] : undefined;
  if (!saved) return null;
  try {
    const draft: CampaignDraft = saved.draft;
    const t = draftTerms(draft);
    return {
      campaign: {
        id: "new",
        title: draft.name.trim() || "Your campaign",
        banner: draftBanner({ ...EMPTY_DRAFT, ...draft }),
        rateCents: t.rateCents ?? 0,
        budgetCents: 0,
      },
      // The budget is chosen here, never below one clip's or one creator's cap.
      minCents: minBudgetCentsFor(draft),
    };
  } catch {
    return null;
  }
}

// Fund (D4.3): the receipt around the payment gateway's window. Always amount-first, for a first
// funding and a top-up alike (docs/designs/fund.md). We send budget + our 10% fee; the gateway
// adds its real processing fee for the method the brand picks, so ours is only an estimate.
// Shown in a centred popup (FundDialog) over the page it was opened from (design review 1C/7A).
export function FundCheckout({
  campaign: given,
  mode,
  demo,
  draftId,
  onClose,
  onDone,
}: {
  campaign: FundCampaign | null;
  mode: "fund" | "add";
  demo?: FundStatus;
  /** A campaign straight from the wizard: its draft's id (?draft=). */
  draftId?: string;
  /** Close the popup without paying. */
  onClose: () => void;
  /** After paying, or when there's nothing left to do here. */
  onDone: () => void;
}) {
  const id = useId();
  // Straight from the wizard: the draft waits in this tab (campaign-wizard.tsx → fund()).
  // undefined while rendering on the server, null when there is none.
  const stored = useSyncExternalStore(noSubscribe, readDraftsRaw, () => undefined);
  const fromDraft = given ? null : draftCampaign(stored, draftId);
  const campaign = given ?? fromDraft?.campaign ?? null;
  const missing = !given && stored !== undefined && !fromDraft;
  // What the brand typed and the credit switch survive Back and reload in this tab (CLAUDE.md →
  // State); forgotten once paid.
  const formKey = `clippifi:fund:${mode}:${given?.id ?? draftId ?? "new"}`;
  const [typed, setAmount, clearAmount] = useTabState<string | null>(`${formKey}:amount`, null);
  const amount = typed ?? (given && mode === "fund" ? dollars(given.budgetCents) : "1,000");
  const [status, setStatus] = useState<FundStatus>(demo === "pending" ? "pending" : demo === "paid" ? "paid" : "idle");
  const [failed, setFailed] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  // The brand's Clippifi credit (Billing). SAMPLE until the ledger (E1).
  const credit = useBrandCredit(SAMPLE_NOW.toISOString().slice(0, 10));
  const [useCredit, setUseCredit, clearUseCredit] = useTabState(`${formKey}:credit`, false);
  const creditUsed = useRef(false);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  // A funded campaign is no longer a draft, so the next New campaign starts empty. Forgotten when
  // the popup closes after paying (Done, Esc or Back), not at once: the receipt still reads it.
  const paidDraft = status === "paid" && !given && draftId ? draftId : null;
  useEffect(() => {
    if (!paidDraft) return;
    return () => {
      storeDraft(paidDraft, null);
    };
  }, [paidDraft]);

  const addCents = parseAmountCents(amount);
  const minCents = fromDraft?.minCents ?? MIN_CAMPAIGN_BUDGET_CENTS;
  const error =
    addCents === null
      ? "Enter an amount, like 1,000"
      : addCents < minCents
        ? minCents > MIN_CAMPAIGN_BUDGET_CENTS
          ? `Minimum is ${formatUSD(minCents)}, your cap for one clip or creator`
          : `Minimum is ${MIN_LABEL}`
        : null;
  const budgetCents = addCents ?? 0;
  // Our 10% fee is on the whole budget, the part paid with credit included (PRODUCT.md 2026-12-08).
  // Credit pays first when the brand switches it on (off by default); processing is only on
  // what's left to pay by transfer or card.
  const live = fundTotals({ mode, currentBudgetCents: campaign?.budgetCents ?? 0, addCents: budgetCents, creditCents: credit.creditCents, useCredit });
  // Paying spends the credit, so the receipt keeps the figures from the moment Pay was pressed.
  const [paidTotals, setPaidTotals] = useState<typeof live | null>(null);
  const { feeCents, creditAppliedCents, processingCents, totalCents, creditOnly } = live;
  const views = campaign && campaign.rateCents > 0 ? estimateViews(budgetCents, campaign.rateCents) : null;
  const busy = status === "opening" || status === "confirming";

  // Credit leaves the balance once the funding goes through (a "Used for …" row in Billing).
  const usedCents = paidTotals?.creditAppliedCents ?? 0;
  useEffect(() => {
    if (status !== "paid") return;
    clearAmount();
    clearUseCredit();
  }, [status, clearAmount, clearUseCredit]);
  useEffect(() => {
    if (status !== "paid" || creditUsed.current || usedCents <= 0 || !campaign) return;
    creditUsed.current = true;
    credit.use(usedCents, campaign.title);
  }, [status, usedCents, campaign, credit]);

  function pay() {
    if (error || busy) return;
    setPaidTotals(live);
    // Credit covers it all: nothing to pay through the gateway.
    if (creditOnly) return setStatus("paid");
    setFailed(false);
    setStatus("opening");
    // SAMPLE: the gateway's window opens here (D4.3); its result is checked by our server before going live.
    timers.current.push(
      setTimeout(() => {
        if (demo === "failed") {
          setStatus("idle");
          setFailed(true);
          return;
        }
        setStatus("confirming");
        timers.current.push(setTimeout(() => setStatus("paid"), 1500));
      }, 900),
    );
  }

  if (missing) {
    return (
      <Frame title="Fund campaign">
        <div className="flex flex-col items-center gap-3 p-8 text-center">
          <p className="text-subhead font-semibold">Nothing to fund yet</p>
          <Button asChild variant="secondary">
            <Link href="/b/campaigns/new" onClick={onClose}>
              New campaign
            </Link>
          </Button>
        </div>
      </Frame>
    );
  }

  if (!campaign) return <Frame title="Fund campaign">{null}</Frame>;

  const title = mode === "add" ? "Add budget" : "Fund campaign";

  if (status === "paid" || status === "pending") {
    const paid = status === "paid";
    return (
      <Frame title={title}>
        <section aria-live="polite" className="flex flex-col items-center gap-4 px-6 py-8 text-center">
          <span className={cn("flex size-14 items-center justify-center rounded-full [&_svg]:size-7", paid ? "bg-brand" : "bg-muted")}>
            {paid ? <CheckCircle /> : <Timer />}
          </span>
          <h2 className="text-section font-semibold tracking-[-0.01em]">
            {paid ? (mode === "add" ? "Budget added" : "Your campaign is live") : "Waiting for your transfer"}
          </h2>
          {paid ? (
            <dl className="flex w-full max-w-72 flex-col gap-2 text-small">
              {(paidTotals?.creditAppliedCents ?? 0) > 0 && <Row label="Clippifi credit" value={formatUSD(paidTotals!.creditAppliedCents)} />}
              <Row label="You paid" value={paidTotals?.creditOnly ? formatUSD(0) : `≈ ${formatUSD((paidTotals ?? live).totalCents)}`} />
              <Row label="New budget" value={formatUSD((paidTotals ?? live).newBudgetCents)} strong />
            </dl>
          ) : (
            <p className="max-w-80 text-small text-muted-foreground">You can leave this page. We&apos;ll let you know when it lands, then the campaign goes live.</p>
          )}
          <Button variant={paid ? "default" : "secondary"} className="mt-2" onClick={onDone}>
            Done
          </Button>
          {paid && <p className="text-caption text-muted-foreground">Your receipt is on its way by email.</p>}
        </section>
      </Frame>
    );
  }

  // Desktop: a checkout in two balanced panes (the Stripe/Apple pattern): on the left, on a soft
  // tinted panel, what you're buying and what it costs, the total at the bottom; on the right,
  // how much and how to pay, Pay at the bottom, level with the total. Phones: one column, in the
  // order campaign, amount, quick adds, credit, summary, Pay (pinned).
  const summary = (
    <dl className="flex flex-col gap-2.5 rounded-inner bg-muted p-4 text-small md:bg-transparent md:p-0">
      {mode === "add" && <Row label="Campaign budget" value={formatUSD(campaign.budgetCents)} />}
      <Row label={mode === "add" ? "Budget added" : "Budget"} value={error ? "—" : formatUSD(budgetCents)} />
      <Row label="Clippifi fee (10%)" value={error ? "—" : formatUSD(feeCents)} />
      {/* Both lines keep their place, so the switch never makes the popup jump: credit shows
          "—" while it's off, processing $0.00 when credit covers everything. */}
      {credit.creditCents > 0 && <Row label="Clippifi credit" value={error || creditAppliedCents === 0 ? "—" : `−${formatUSD(creditAppliedCents)}`} />}
      <Row label="Processing (est.)" value={error ? "—" : creditOnly ? formatUSD(0) : `+${formatUSD(processingCents)}`} />
      <div className="h-px bg-hairline" />
      <div className="flex items-baseline justify-between gap-4">
        <dt className="font-semibold">Total charged</dt>
        <dd aria-live="polite" className="text-stat font-semibold tabular-nums">{error ? "—" : creditOnly ? formatUSD(0) : `≈ ${formatUSD(totalCents)}`}</dd>
      </div>
      <p className="text-caption text-muted-foreground">{creditOnly ? "Paid with your credit." : "Exact amount shown at payment."}</p>
    </dl>
  );

  return (
    <Frame title={title}>
      <div data-fund-wide className={cn(AREAS_PHONE, AREAS_WIDE)}>
        {/* What you're funding: full-width artwork on phones; a small thumbnail beside the name on the left pane. */}
        <div className="flex flex-col gap-3 px-5 pb-1 [grid-area:campaign] md:flex-row md:items-center md:gap-3 md:self-start md:px-6 md:pt-2 md:pb-6">
          <CampaignBanner banner={campaign.banner} className="aspect-[3/1] w-full rounded-inner md:aspect-video md:w-24 md:shrink-0 md:rounded-thumb" />
          <span className="min-w-0">
            <span className="block truncate text-body font-semibold md:line-clamp-2 md:whitespace-normal">{campaign.title}</span>
            <span className="flex items-center gap-1 text-caption text-muted-foreground">
              <TikTokIcon className="size-3" />
              TikTok{campaign.rateCents > 0 && ` · ${formatRate(campaign.rateCents, "short")}`}
            </span>
          </span>
        </div>

        <div className="flex flex-col items-center gap-2 bg-[radial-gradient(closest-side,var(--color-brand-100),transparent)] px-5 pt-4 pb-4 [grid-area:amount] md:px-6 md:pt-2 dark:bg-none">
          <label htmlFor={`${id}-amount`} className="text-small text-muted-foreground">
            {mode === "add" ? "Budget to add" : "Campaign budget"}
          </label>
          <div className="flex items-baseline justify-center gap-1">
            <span aria-hidden className="text-[2rem] font-semibold text-muted-foreground">$</span>
            <input
              id={`${id}-amount`}
              inputMode="decimal"
              autoComplete="off"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              aria-invalid={Boolean(error)}
              aria-describedby={`${id}-amount-hint`}
              disabled={busy}
              className="w-auto min-w-[2ch] max-w-[9ch] rounded-inner bg-transparent px-1 text-[3rem] [field-sizing:content] leading-none font-semibold tracking-[-0.03em] tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            />
          </div>
          <Slider
            tone="brand"
            aria-label={mode === "add" ? "Budget to add" : "Campaign budget"}
            min={minCents / 100}
            max={Math.max(SLIDER_MAX_DOLLARS, budgetCents / 100)}
            step={50}
            value={[Math.max(minCents / 100, budgetCents / 100)]}
            onValueChange={([v]) => setAmount(dollars(v * 100))}
            disabled={busy}
            className="mt-3"
          />
          <p id={`${id}-amount-hint`} className={cn("text-caption", error ? "font-medium text-destructive" : "text-muted-foreground")}>
            {error ?? `Minimum ${minCents > MIN_CAMPAIGN_BUDGET_CENTS ? formatUSD(minCents) : MIN_LABEL}${views !== null ? ` · ≈ ${formatCompact(views)} ${mode === "add" ? "more " : ""}views` : ""}`}
          </p>
        </div>

        <div className="grid grid-cols-4 gap-2 px-5 pb-5 [grid-area:quick] md:px-6">
          {QUICK_ADD.map((d) => (
            <Button
              key={d}
              type="button"
              variant="secondary"
              className="px-2"
              disabled={busy}
              onClick={() => setAmount(dollars((addCents ?? 0) + d * 100))}
              aria-label={`Add ${formatUSD(d * 100)}`}
            >
              +{d >= 1000 ? `$${d / 1000}K` : `$${d}`}
            </Button>
          ))}
        </div>

        <div className="[grid-area:credit] md:px-1">
          {credit.creditCents > 0 && (
            <label className="mx-5 mb-3 flex cursor-pointer items-center justify-between gap-3 rounded-inner border border-hairline px-4 py-3 text-small">
              <span>
                <span className="font-semibold">Use my credit</span>{" "}
                <span className="text-muted-foreground tabular-nums">{formatUSD(credit.creditCents)}</span>
              </span>
              <Switch checked={useCredit} onCheckedChange={setUseCredit} disabled={busy} aria-label={`Use my credit, ${formatUSD(credit.creditCents)}`} />
            </label>
          )}
        </div>

        {/* The left pane's breakdown sits at its foot, so the total lines up with Pay. */}
        <div className="flex flex-col justify-end px-5 pb-5 [grid-area:summary] md:px-6 md:pb-6">{summary}</div>

        {/* Pinned to the popup's bottom so the button never scrolls away on short phones (decision 9);
            on desktop it sits at the foot of the right pane, level with the total. */}
        <div className="sticky bottom-0 z-10 flex flex-col justify-end gap-2 bg-popover px-5 pt-3 pb-5 [grid-area:pay] md:static md:px-6 md:pt-0 md:pb-6">
          {failed && (
            <div role="alert" className="mb-2 flex gap-3 rounded-inner bg-destructive-muted p-4 text-small">
              <Warning className="mt-0.5 size-4 shrink-0 text-destructive" />
              <span>
                <span className="block font-semibold">Your payment didn&apos;t go through</span>
                Your bank declined it. Nothing was charged. Try again, or pick another way to pay.
              </span>
            </div>
          )}
          {/* Funding is a core money action: brand yellow (DESIGN.md: Buttons). */}
          <Button variant="brand" size="lg" className="w-full" onClick={pay} disabled={Boolean(error) || busy} aria-describedby={error ? `${id}-amount-hint` : undefined}>
            {busy ? <Spinner className="animate-spin" /> : <Lock />}
            {status === "opening" ? "Opening payment…" : status === "confirming" ? "Confirming your payment…" : failed ? "Try again" : creditOnly ? "Fund with credit" : "Pay securely"}
          </Button>
          <p className="text-center text-caption text-muted-foreground">
            By paying you accept the{" "}
            <Link href="/terms" className="font-medium text-foreground underline-offset-4 hover:underline">
              Terms of Service
            </Link>
            .
          </p>
        </div>
      </div>
    </Frame>
  );
}

// Grid areas for the checkout (phones: one column; desktop: the two panes).
const AREAS_PHONE = "grid grid-cols-1 [grid-template-areas:'campaign'_'amount'_'quick'_'credit'_'summary'_'pay']";
const AREAS_WIDE =
  "md:grid-cols-2 md:grid-rows-[auto_auto_auto_1fr] md:[grid-template-areas:'campaign_amount'_'summary_quick'_'summary_credit'_'summary_pay']";

// The popup's frame: our mark and the title on top (the dialog adds the close button), then the
// content. The dialog itself scrolls on short screens.
function Frame({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <div className="flex items-center gap-2 px-5 pt-5 pb-4">
        <Logo className="size-5" />
        <DialogTitle className="text-body font-semibold">{title}</DialogTitle>
        <DialogDescription className="sr-only">Choose the amount, then pay securely.</DialogDescription>
      </div>
      {children}
    </>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className={strong ? "font-semibold" : "text-muted-foreground"}>{label}</dt>
      <dd className={cn("tabular-nums", strong ? "font-semibold" : "font-medium")}>{value}</dd>
    </div>
  );
}
