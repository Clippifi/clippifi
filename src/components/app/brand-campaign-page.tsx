"use client";

import Link from "next/link";
import { parseAsStringLiteral, useQueryStates } from "nuqs";
import { useState } from "react";
import { toast } from "sonner";
import { STATUS } from "@/components/app/brand-campaign-row";
import { BudgetMeter } from "@/components/app/budget-meter";
import { CampaignBanner } from "@/components/app/campaign-banner";
import { LinkBadge } from "@/components/app/link-list";
import { TikTokIcon } from "@/components/app/platform-icons";
import { ResponsiveDialog } from "@/components/app/responsive-dialog";
import { ReviewView } from "@/components/app/review-view";
import { TypeIcon, typesLabel } from "@/components/app/types-picker";
import { AlertCircle, ArrowLeft, ChevronRight, MoreHorizontal, Pause, Pencil, Play, Plus, Stop } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQueryHref } from "@/hooks/use-query-href";
import { useTabState } from "@/hooks/use-tab-state";
import { brandRates } from "@/lib/campaign-math";
import { formatCompact, formatDate, formatUSD, formatUSDCompact } from "@/lib/format";
import type { BrandCampaignPageData } from "@/lib/sample-brand";
import { cn } from "@/lib/utils";

// D4.4 Brand campaign page: the campaign itself from the brand's side (design review, 2026-12-03;
// private-docs/docs/designs/brand-campaign-page.md). Details first, Submissions (this campaign's
// review), Creators. Actions in the header like Home and Campaigns; Fund/Add budget open the
// popup (?fund=). As few words as possible: the badge and the button do the talking.

type PageState = "draft" | "awaiting_payment" | "live" | "out_of_budget" | "paused" | "ending" | "refunding" | "ended";
const BADGE: Record<PageState, { label: string; variant: (typeof STATUS)[keyof typeof STATUS]["variant"] | "destructive" }> = {
  ...STATUS,
  out_of_budget: { label: "Out of budget", variant: "warning" },
  ending: { label: "Ending", variant: "warning" },
  refunding: { label: "Refunding", variant: "info" },
};
const TABS = ["details", "submissions", "creators"] as const;
const REASONS = ["Fake or low-quality views", "I'll relaunch later", "Not performing", "Other"] as const;

export function BrandCampaignPage({ data, sampleNow }: { data: BrandCampaignPageData; sampleNow: string }) {
  const { item, money } = data;
  const c = item.campaign;
  const withQuery = useQueryHref();
  const [{ tab }, setQuery] = useQueryStates({ tab: parseAsStringLiteral(TABS).withDefault("details"), status: parseAsStringLiteral(["pending", "approved", "rejected"] as const) });

  // SAMPLE: pause and end change the campaign on this device until the engine stores them (E2).
  const start: PageState = item.status === "live" && money.leftCents === 0 ? "out_of_budget" : item.status;
  const [state, setState] = useTabState<PageState>(`clippifi:campaign-state:${c.id}`, start, "device");
  const [refund, setRefund] = useTabState<number | null>(`clippifi:campaign-refund:${c.id}`, null, "device");
  // What Submissions has decided in this tab (review-view keeps it under this key).
  const [decided] = useTabState<Record<string, unknown>>("clippifi:submissions:decided", {});
  const toDecide = data.pastMinimumIds.filter((id) => !decided[id]).length;
  const waiting = data.clips.filter((r) => r.status === "pending" && !decided[r.id]).length;

  const [dialog, setDialog] = useState<"pause" | "refund" | null>(null);
  const funded = state !== "draft" && state !== "awaiting_payment";
  const running = state === "live" || state === "out_of_budget" || state === "paused";
  const showTabs = funded;
  const current = showTabs ? tab : "details";
  const spentCents = money.paidOutCents + money.owedCents;

  function end() {
    setState("ending");
    if (toDecide === 0) setDialog("refund");
    else setQuery({ tab: "submissions", status: "pending" });
  }

  const primary =
    state === "draft" ? (
      <Button asChild variant="brand">
        <Link href={withQuery(`?fund=${c.id}`)}>Fund campaign</Link>
      </Button>
    ) : state === "awaiting_payment" ? (
      <Button asChild variant="secondary">
        <Link href={withQuery(`?fund=${c.id}`)}>Check payment</Link>
      </Button>
    ) : running ? (
      <Button asChild variant="brand">
        <Link href={withQuery(`?fund=${c.id}`)}>
          <Plus />
          Add budget
        </Link>
      </Button>
    ) : null;

  const canEdit = state === "draft" || running;
  const editHref = `/b/campaigns/new?campaign=${encodeURIComponent(c.id)}`;
  const menu = (running || state === "ending") && (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" size="icon" aria-label="More actions">
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {state === "paused" || state === "ending" ? (
          <DropdownMenuItem
            onSelect={() => {
              setState(money.leftCents === 0 ? "out_of_budget" : "live");
              toast.success(state === "ending" ? "Ending cancelled" : "Campaign resumed");
            }}
          >
            <Play />
            Resume
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem onSelect={() => setDialog("pause")}>
            <Pause />
            Pause
          </DropdownMenuItem>
        )}
        {state !== "ending" && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={end}>
              <Stop />
              End campaign
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div className="@container/campaign flex flex-col gap-5">
      {/* Header: back, the campaign, its chips, the actions (like Home and Campaigns). */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <Link href="/b/campaigns" className="tap-target flex items-center gap-1.5 text-small font-medium text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" />
            Campaigns
          </Link>
          {/* Phones: Edit and … sit in the top row; the yellow action gets its own full row below. */}
          <div className="flex items-center gap-2 @3xl/campaign:hidden">
            {canEdit && (
              <Button asChild variant="secondary" size="icon" aria-label="Edit campaign">
                <Link href={editHref}>
                  <Pencil />
                </Link>
              </Button>
            )}
            {menu}
          </div>
        </div>

        <div className="flex flex-col gap-4 @3xl/campaign:flex-row @3xl/campaign:items-start @3xl/campaign:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <CampaignBanner banner={c.banner} className="aspect-auto size-12 shrink-0 rounded-thumb @3xl/campaign:hidden" />
            <div className="flex min-w-0 flex-col gap-2">
              <h1 className="text-page font-bold tracking-[-0.025em] text-balance">{c.title}</h1>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant={BADGE[state].variant}>{BADGE[state].label}</Badge>
                {c.types.map((t) => (
                  <Badge key={t} variant="secondary">
                    <TypeIcon type={t} className="size-3.5" />
                    {typesLabel([t])}
                  </Badge>
                ))}
                <Badge variant="secondary">
                  <TikTokIcon className="size-3.5" />
                  TikTok
                </Badge>
              </div>
            </div>
          </div>
          <div className="hidden shrink-0 items-center gap-2 @3xl/campaign:flex">
            {canEdit && (
              <Button asChild variant="secondary">
                <Link href={editHref}>
                  <Pencil />
                  Edit
                </Link>
              </Button>
            )}
            {menu}
            {primary}
          </div>
        </div>

        {/* Phones: the budget, then the one money action, full width (design review 1A, 1C). */}
        <div className="flex flex-col gap-3 @3xl/campaign:hidden">
          {funded && <BudgetMeter spentCents={spentCents} budgetCents={money.budgetCents} />}
          {primary && <div className="[&>*]:w-full">{primary}</div>}
        </div>
      </div>

      {state === "ending" && (
        <Notice
          text={toDecide > 0 ? `Decide ${toDecide} clip${toDecide === 1 ? "" : "s"}` : "Ready to end"}
          action={toDecide > 0 ? "Review" : "Finish"}
          onAction={() => (toDecide > 0 ? setQuery({ tab: "submissions", status: "pending" }) : setDialog("refund"))}
        />
      )}
      {state === "refunding" && refund !== null && <Notice tone="info" text={`${formatUSD(refund)} refund · 5 business days`} />}
      {running && waiting > 0 && current !== "submissions" && (
        <Notice text={`Review ${waiting} clip${waiting === 1 ? "" : "s"}`} action="Review" onAction={() => setQuery({ tab: "submissions", status: "pending" })} />
      )}

      {showTabs && (
        <div className="sticky top-0 z-10 -mx-4 bg-background px-4 py-1 md:static md:mx-0 md:p-0">
          <Tabs value={current} onValueChange={(v) => setQuery({ tab: v as (typeof TABS)[number], status: null })}>
            <TabsList aria-label="Campaign">
              <TabsTrigger value="details">Details</TabsTrigger>
              <TabsTrigger value="submissions">
                Submissions {waiting > 0 && <span data-count>{waiting}</span>}
              </TabsTrigger>
              <TabsTrigger value="creators">
                Creators <span data-count>{formatCompact(data.creatorCount)}</span>
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      )}

      {current === "details" && (
        <div className="grid grid-cols-1 gap-5 @4xl/campaign:grid-cols-[minmax(0,1fr)_20rem] @4xl/campaign:items-start">
          <Details data={data} />
          <aside className="hidden flex-col gap-3 rounded-card bg-card p-3 @3xl/campaign:flex @4xl/campaign:sticky @4xl/campaign:top-4">
            <CampaignBanner banner={c.banner} className="rounded-inner" />
            {funded && <BudgetMeter spentCents={spentCents} budgetCents={money.budgetCents} className="px-1 pb-1" />}
          </aside>
        </div>
      )}
      {current === "submissions" && <ReviewView clips={data.clips} sampleNow={sampleNow} hasLiveCampaign={running} lockedCampaign={c.id} />}
      {current === "creators" && <Creators data={data} />}

      <ResponsiveDialog
        open={dialog === "pause"}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Pause campaign?"
        description="New clips stop. Views still count, paid when you resume."
        footer={
          <>
            <Button
              onClick={() => {
                setState("paused");
                setDialog(null);
                toast.success("Campaign paused");
              }}
            >
              Pause
            </Button>
            <Button variant="secondary" onClick={() => setDialog(null)}>
              Cancel
            </Button>
          </>
        }
      />
      <RefundDialog
        open={dialog === "refund"}
        data={data}
        onClose={() => setDialog(null)}
        onConfirm={(cents) => {
          setRefund(cents);
          setState("refunding");
          setDialog(null);
          toast.success("Refund requested");
        }}
      />
    </div>
  );
}

function Notice({ text, action, onAction, tone = "warning" }: { text: string; action?: string; onAction?: () => void; tone?: "warning" | "info" }) {
  return (
    <div className={cn("flex items-center gap-3 rounded-card px-4 py-3", tone === "warning" ? "bg-warning-muted" : "bg-info-muted")}>
      <AlertCircle className={cn("size-4.5 shrink-0", tone === "warning" ? "text-warning" : "text-info")} />
      <span className="min-w-0 flex-1 text-body font-semibold">{text}</span>
      {action && onAction && (
        <Button size="sm" variant="secondary" onClick={onAction} className="bg-card">
          {action}
          <ChevronRight className="size-3.5" />
        </Button>
      )}
    </div>
  );
}

// The campaign as creators see it: the rate card (the money) as its own block, the rest as rows
// in one surface (design review 4A: no stack of boxes).
function Details({ data }: { data: BrandCampaignPageData }) {
  const c = data.item.campaign;
  const rows: [string, React.ReactNode][] = [
    ["Brief", <p key="b" className="text-body leading-6 whitespace-pre-line">{c.brief}</p>],
    [
      "Rules",
      c.rules.length > 0 ? (
        <ul key="r" className="flex list-disc flex-col gap-1 pl-4 text-body marker:text-muted-foreground">
          {c.rules.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      ) : (
        <span key="r" className="text-muted-foreground">—</span>
      ),
    ],
    [
      "Tags",
      <div key="t" className="flex flex-wrap gap-1.5">
        {data.tags.map((t) => (
          <Badge key={t} variant="secondary" className="h-7 px-2.5 text-small">
            {t}
          </Badge>
        ))}
      </div>,
    ],
    [
      "Materials",
      <div key="m" className="flex flex-wrap gap-2">
        {data.materials.map((m) => (
          <LinkBadge key={m.url} {...m} />
        ))}
      </div>,
    ],
    ["Runs", <span key="d" className="text-body">{`From ${formatDate(c.launchedAt)} · until the budget runs out`}</span>],
  ];
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {brandRates(c).map(({ platform, rate }) => (
        <section key={platform} aria-label="Pay" className="flex flex-col gap-3 rounded-card bg-card p-4 sm:p-5">
          <div className="flex items-center gap-2 text-small text-muted-foreground">
            <TikTokIcon className="size-4 text-foreground" />
            TikTok
          </div>
          <p className="text-stat font-semibold tabular-nums">
            {formatUSD(rate.rateCents)}
            <span className="text-body font-medium text-muted-foreground"> per 1K views</span>
          </p>
          <div className="flex flex-wrap gap-2">
            <Pill>{formatUSDCompact(rate.minPayoutCents)} min</Pill>
            <Pill>{formatUSDCompact(rate.maxPerClipCents)} max</Pill>
            {c.maxPerCreatorCents > 0 && <Pill>{formatUSDCompact(c.maxPerCreatorCents)} per creator</Pill>}
          </div>
        </section>
      ))}
      <dl className="flex flex-col divide-y divide-hairline rounded-card bg-card px-4 sm:px-5">
        {rows.map(([label, value]) => (
          <div key={label} className="flex flex-col gap-1.5 py-4 sm:flex-row sm:gap-6">
            <dt className="w-24 shrink-0 text-small font-medium text-muted-foreground sm:pt-0.5">{label}</dt>
            <dd className="min-w-0 flex-1">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Pill({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex h-8 items-center rounded-full bg-muted px-3 text-small font-semibold tabular-nums">{children}</span>;
}

function Creators({ data }: { data: BrandCampaignPageData }) {
  if (data.creators.length === 0) {
    return <p className="rounded-card bg-card px-4 py-10 text-center text-body text-muted-foreground">No creators yet.</p>;
  }
  return (
    <ul className="flex flex-col divide-y divide-hairline rounded-card bg-card px-4 sm:px-5">
      {data.creators.map((p) => (
        <li key={p.handle} className="flex items-center gap-3 py-3.5">
          <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-small font-semibold">
            {p.name.slice(0, 1)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-body font-semibold">@{p.handle}</span>
            <span className="block truncate text-caption text-muted-foreground tabular-nums">
              {p.clips} clip{p.clips === 1 ? "" : "s"} · {formatCompact(p.views)} views
            </span>
          </span>
          <span className="shrink-0 text-body font-semibold tabular-nums">{formatUSD(p.earnedCents)}</span>
        </li>
      ))}
    </ul>
  );
}

// End and refund, step 3 (design review 3A; FOUNDATION §7): paid and owed are final, clips under
// their minimum are rejected, only untouched budget comes back; our 10% fee is kept; the refund
// fee isn't decided yet. Numbers do the talking.
function RefundDialog({ open, data, onClose, onConfirm }: { open: boolean; data: BrandCampaignPageData; onClose: () => void; onConfirm: (cents: number) => void }) {
  const [reason, setReason] = useState<(typeof REASONS)[number] | null>(null);
  const m = data.money;
  const refundCents = m.leftCents;
  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title="End and refund"
      footer={
        <>
          <Button variant="destructive" onClick={() => onConfirm(refundCents)}>
            End and refund
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
        </>
      }
    >
      <dl className="flex flex-col gap-2.5 rounded-inner bg-muted p-4 text-small">
        <MoneyRow label="Paid out" value={formatUSD(m.paidOutCents)} />
        <MoneyRow label="Owed to creators" value={formatUSD(m.owedCents)} />
        {data.underMinimumCount > 0 && <MoneyRow label="Under minimum" value={`${data.underMinimumCount} clip${data.underMinimumCount === 1 ? "" : "s"} rejected`} />}
        <MoneyRow label="Clippifi fee (10%)" value="Kept" />
        <MoneyRow label="Refund fee" value="—" />
        <div className="h-px bg-hairline" />
        <div className="flex items-baseline justify-between gap-4">
          <dt className="font-semibold">Refund</dt>
          <dd className="text-stat font-semibold tabular-nums">{formatUSD(refundCents)}</dd>
        </div>
      </dl>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-small font-semibold">
          Why? <span className="font-normal text-muted-foreground">Optional</span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {REASONS.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={reason === r}
              onClick={() => setReason(reason === r ? null : r)}
              className="h-9 rounded-full bg-muted px-3.5 text-small font-medium transition-colors hover:bg-[color-mix(in_oklch,var(--muted),var(--foreground)_7%)] aria-pressed:bg-foreground aria-pressed:text-background"
            >
              {r}
            </button>
          ))}
        </div>
      </fieldset>
    </ResponsiveDialog>
  );
}

function MoneyRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  );
}
