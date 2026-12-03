"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { CampaignBanner } from "@/components/app/campaign-banner";
import { TikTokIcon } from "@/components/app/platform-icons";
import { ArrowLeft, CheckCircle, Lock, Spinner, Timer, Warning } from "@/components/icons";
import Logo from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { brandFeeCents, MIN_CAMPAIGN_BUDGET_CENTS, processingEstimateCents } from "@/lib/brand-math";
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
export function FundCheckout({
  campaign: given,
  mode,
  demo,
  draftId,
}: {
  campaign: FundCampaign | null;
  mode: "fund" | "add";
  demo?: FundStatus;
  /** A campaign straight from the wizard: its draft's id (?draft=). */
  draftId?: string;
}) {
  const router = useRouter();
  const id = useId();
  // Straight from the wizard: the draft waits in this tab (campaign-wizard.tsx → fund()).
  // undefined while rendering on the server, null when there is none.
  const stored = useSyncExternalStore(noSubscribe, readDraftsRaw, () => undefined);
  const fromDraft = given ? null : draftCampaign(stored, draftId);
  const campaign = given ?? fromDraft?.campaign ?? null;
  const missing = !given && stored !== undefined && !fromDraft;
  const [typed, setAmount] = useState<string | null>(null);
  const amount = typed ?? (given && mode === "fund" ? dollars(given.budgetCents) : "1,000");
  const [status, setStatus] = useState<FundStatus>(demo === "pending" ? "pending" : demo === "paid" ? "paid" : "idle");
  const [failed, setFailed] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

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
  const feeCents = brandFeeCents(budgetCents);
  const processingCents = processingEstimateCents(budgetCents + feeCents);
  const totalCents = budgetCents + feeCents + processingCents;
  const views = campaign && campaign.rateCents > 0 ? estimateViews(budgetCents, campaign.rateCents) : null;
  const busy = status === "opening" || status === "confirming";
  const backHref = "/b/campaigns";

  function pay() {
    if (error || busy) return;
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
        timers.current.push(
          setTimeout(() => {
            setStatus("paid");
            // A funded campaign is no longer a draft: the next New campaign starts empty.
            if (campaign?.id === "new") {
              if (draftId) storeDraft(draftId, null);
            }
          }, 1500),
        );
      }, 900),
    );
  }

  if (missing) {
    return (
      <Frame back={backHref} title="Fund campaign">
        <div className="flex flex-col items-center gap-3 rounded-card bg-card p-8 text-center">
          <h2 className="text-subhead font-semibold">Nothing to fund yet</h2>
          <p className="text-small text-muted-foreground">Set up your campaign first, then fund it from the last step.</p>
          <Button asChild variant="secondary">
            <Link href="/b/campaigns/new">New campaign</Link>
          </Button>
        </div>
      </Frame>
    );
  }

  if (!campaign) return <Frame back={backHref} title="Fund campaign">{null}</Frame>;

  const title = mode === "add" ? "Add budget" : "Fund campaign";

  if (status === "paid" || status === "pending") {
    const paid = status === "paid";
    return (
      <Frame back={backHref} title={title}>
        <section aria-live="polite" className="flex flex-col items-center gap-4 rounded-card bg-card px-6 py-10 text-center">
          <span className={cn("flex size-14 items-center justify-center rounded-full [&_svg]:size-7", paid ? "bg-brand" : "bg-muted")}>
            {paid ? <CheckCircle /> : <Timer />}
          </span>
          <h2 className="text-section font-semibold tracking-[-0.01em]">
            {paid ? (mode === "add" ? "Budget added" : "Your campaign is live") : "Waiting for your transfer"}
          </h2>
          {paid ? (
            <dl className="flex w-full max-w-72 flex-col gap-2 text-small">
              <Row label="You paid" value={`≈ ${formatUSD(totalCents)}`} />
              <Row label="New budget" value={formatUSD(campaign.budgetCents + budgetCents)} strong />
            </dl>
          ) : (
            <p className="max-w-80 text-small text-muted-foreground">You can leave this page. We&apos;ll let you know when it lands, then the campaign goes live.</p>
          )}
          <Button asChild variant={paid ? "default" : "secondary"} className="mt-2">
            <Link href={backHref}>{paid ? "Go to Campaigns" : "Back to Campaigns"}</Link>
          </Button>
          {paid && <p className="text-caption text-muted-foreground">Your receipt is on its way by email.</p>}
        </section>
      </Frame>
    );
  }

  return (
    <Frame back={backHref} title={title} onBack={campaign.id === "new" ? () => router.back() : undefined}>
      <div className="flex flex-col overflow-hidden rounded-card bg-card">
        <div className="flex items-center gap-3 border-b border-hairline px-5 py-3.5">
          <CampaignBanner banner={campaign.banner} className="aspect-auto h-9 w-16 shrink-0 rounded-thumb" />
          <span className="min-w-0">
            <span className="block truncate text-small font-semibold">{campaign.title}</span>
            <span className="flex items-center gap-1 text-caption text-muted-foreground">
              <TikTokIcon className="size-3" />
              TikTok{campaign.rateCents > 0 && ` · ${formatRate(campaign.rateCents, "short")}`}
            </span>
          </span>
        </div>

        <div className="flex flex-col items-center gap-2 bg-[radial-gradient(ellipse_at_50%_20%,var(--color-brand-100),transparent_70%)] px-5 pt-7 pb-5 dark:bg-none">
          <label htmlFor={`${id}-amount`} className="text-small text-muted-foreground">
            {mode === "add" ? "Budget to add" : "Campaign budget"}
          </label>
          <div className="flex items-baseline justify-center gap-1">
            <span aria-hidden className="text-[32px] font-semibold text-muted-foreground">$</span>
            <input
              id={`${id}-amount`}
              inputMode="decimal"
              autoComplete="off"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              aria-invalid={Boolean(error)}
              aria-describedby={`${id}-amount-hint`}
              disabled={busy}
              className="w-auto min-w-[2ch] max-w-[9ch] rounded-inner bg-transparent px-1 text-[48px] [field-sizing:content] leading-none font-semibold tracking-[-0.03em] tabular-nums outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </div>
          <Slider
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

        <div className="grid grid-cols-4 gap-2 px-5 pb-5">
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

        <dl className="mx-5 mb-5 flex flex-col gap-2.5 rounded-inner bg-muted p-4 text-small">
          {mode === "add" && <Row label="Campaign budget" value={formatUSD(campaign.budgetCents)} />}
          <Row label={mode === "add" ? "Budget added" : "Budget"} value={error ? "—" : formatUSD(budgetCents)} />
          <Row label="Clippifi fee (10%)" value={error ? "—" : formatUSD(feeCents)} />
          <Row label="Processing (est.)" value={error ? "—" : `+${formatUSD(processingCents)}`} />
          <div className="h-px bg-hairline" />
          <div className="flex items-baseline justify-between gap-4">
            <dt className="font-semibold">Total charged</dt>
            <dd aria-live="polite" className="text-stat font-semibold tabular-nums">{error ? "—" : `≈ ${formatUSD(totalCents)}`}</dd>
          </div>
          <p className="text-caption text-muted-foreground">Exact amount shown at payment.</p>
        </dl>
      </div>

      {failed && (
        <div role="alert" className="flex gap-3 rounded-card bg-destructive-muted p-4 text-small">
          <Warning className="mt-0.5 size-4 shrink-0 text-destructive" />
          <span>
            <span className="block font-semibold">Your payment didn&apos;t go through</span>
            Your bank declined it. Nothing was charged. Try again, or pick another way to pay.
          </span>
        </div>
      )}

      {/* Phones: pinned to the bottom so the button never scrolls away (decision 9). */}
      <div className="fixed inset-x-0 bottom-0 z-10 flex flex-col items-center gap-2 bg-background/95 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgb(0_0_0/0.06)] backdrop-blur md:static md:bg-transparent md:p-0 md:shadow-none md:backdrop-blur-none">
        {/* Funding is a core money action: brand yellow (DESIGN.md → Buttons). */}
        <Button variant="brand" size="lg" className="w-full" onClick={pay} disabled={Boolean(error) || busy} aria-describedby={error ? `${id}-amount-hint` : undefined}>
          {busy ? <Spinner className="animate-spin" /> : <Lock />}
          {status === "opening" ? "Opening payment…" : status === "confirming" ? "Confirming your payment…" : failed ? "Try again" : "Pay securely"}
        </Button>
        <p className="text-caption text-muted-foreground">
          By paying you accept the{" "}
          <Link href="/terms" className="font-medium text-foreground underline-offset-4 hover:underline">
            Terms of Service
          </Link>
          .
        </p>
      </div>
    </Frame>
  );
}

// The focused checkout frame: a top bar with the way back, one centred column.
function Frame({ back, onBack, title, children }: { back: string; onBack?: () => void; title: string; children: React.ReactNode }) {
  const backClass = "tap-target flex items-center gap-1.5 text-small font-medium text-muted-foreground transition-colors hover:text-foreground";
  return (
    <>
      <header className="flex h-16 items-center justify-between border-b border-hairline px-4 md:px-8">
        {onBack ? (
          <button type="button" onClick={onBack} className={backClass}>
            <ArrowLeft className="size-4" />
            Back
          </button>
        ) : (
          <Link href={back} className={backClass}>
            <ArrowLeft className="size-4" />
            Back
          </Link>
        )}
        {/* Where you are: the page name, with our mark so the frame still reads as Clippifi. */}
        <span className="flex min-w-0 items-center gap-2">
          <Logo className="size-5" />
          <h1 className="truncate text-body font-semibold">{title}</h1>
        </span>
        <span className="w-14" aria-hidden />
      </header>
      <main className="mx-auto flex w-full max-w-[460px] flex-col gap-4 px-4 pt-6 pb-40 md:pt-10 md:pb-10">{children}</main>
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
