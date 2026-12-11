"use client";

import Link from "next/link";
import { parseAsStringLiteral, useQueryStates } from "nuqs";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { STATUS } from "@/components/app/brand-campaign-row";
import { cn } from "@/lib/utils";
import { HeaderAction, StickyTabs } from "@/components/app/header-action";
import { UserAvatar } from "@/components/app/user-avatar";
import { BudgetMeter } from "@/components/app/budget-meter";
import { CampaignBanner } from "@/components/app/campaign-banner";
import { LinkBadge } from "@/components/app/link-list";
import { TikTokIcon } from "@/components/app/platform-icons";
import { ResponsiveDialog } from "@/components/app/responsive-dialog";
import { ReviewView } from "@/components/app/review-view";
import { TypeIcon, typesLabel } from "@/components/app/types-picker";
import { Analytics, ArrowLeft, Eye, Medal, MoreHorizontal, Pause, Pencil, Play, Plus, Stop } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQueryHref } from "@/hooks/use-query-href";
import { useTabState } from "@/hooks/use-tab-state";
import { brandRates } from "@/lib/campaign-math";
import { easiestFirstPayoutViews } from "@/lib/campaign-math";
import { applyEdits, campaignEditsKey, campaignStateKey, type CampaignEdits } from "@/lib/campaign-sync";
import { formatCompact, formatDate, formatUSD, formatUSDCompact } from "@/lib/format";
import type { BrandCampaignPageData } from "@/lib/sample-brand";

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

/** `links`: a draft saved from the wizard on this device (SAMPLE until E2): Edit reopens that draft,
 *  and Fund opens the popup for it (null until the draft is complete enough to fund). */
export function BrandCampaignPage({
  data: raw,
  sampleNow,
  links,
}: {
  data: BrandCampaignPageData;
  sampleNow: string;
  links?: { edit: string; fund: string | null };
}) {
  // SAMPLE: saved edits (Edit → Save changes) shown here and on the creator page (campaign-sync).
  const [edits] = useTabState<CampaignEdits | null>(campaignEditsKey(raw.item.campaign.id), null, "device");
  const data = useMemo(
    () =>
      edits
        ? { ...raw, item: { ...raw.item, campaign: applyEdits(raw.item.campaign, edits) }, tags: edits.tags, materials: edits.links }
        : raw,
    [raw, edits],
  );
  const { item, money } = data;
  const c = item.campaign;
  const withQuery = useQueryHref();
  const [{ tab }, setQuery] = useQueryStates({ tab: parseAsStringLiteral(TABS).withDefault("details"), status: parseAsStringLiteral(["pending", "approved", "rejected"] as const) });

  // SAMPLE: pause and end change the campaign on this device until the engine stores them (E2).
  const start: PageState = item.status === "live" && money.leftCents === 0 ? "out_of_budget" : item.status;
  const [state, setState] = useTabState<PageState>(campaignStateKey(c.id), start, "device");
  const [refund, setRefund] = useTabState<number | null>(`clippifi:campaign-refund:${c.id}`, null, "device");
  // What Submissions has decided in this tab (review-view keeps it under this key).
  const [decided] = useTabState<Record<string, unknown>>("clippifi:submissions:decided", {});
  const toDecide = data.pastMinimumIds.filter((id) => !decided[id]).length;
  const waiting = data.clips.filter((r) => r.status === "pending" && !decided[r.id]).length;

  const [dialog, setDialog] = useState<"pause" | "refund" | null>(null);
  const funded = state !== "draft" && state !== "awaiting_payment";
  const running = state === "live" || state === "out_of_budget" || state === "paused";
  // Analytics only has something to show once the campaign was funded.
  const hasResults = funded;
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
      links && !links.fund ? (
        // Not complete enough to fund yet: finish it in the wizard first.
        <Button asChild variant="secondary">
          <Link href={links.edit}>Finish setup</Link>
        </Button>
      ) : (
        <Button asChild variant="brand">
          <Link href={withQuery(links?.fund ?? `?fund=${c.id}`)}>Fund campaign</Link>
        </Button>
      )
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
    ) : state === "ending" ? (
      // No banner (they read as cheap): the header button carries the last step. Clips past their
      // minimum must be decided first, so it sends you there until they are.
      <Button
        onClick={() => {
          if (toDecide === 0) return setDialog("refund");
          setQuery({ tab: "submissions", status: "pending" });
          toast(`Decide ${toDecide} clip${toDecide === 1 ? "" : "s"} first`);
        }}
      >
        Finish ending
      </Button>
    ) : null;

  const canEdit = state === "draft" || running;
  const editHref = links?.edit ?? `/b/campaigns/new?campaign=${encodeURIComponent(c.id)}`;
  // What creators see before joining (the creator page, joining switched off).
  const previewHref = `/b/campaigns/${encodeURIComponent(c.id)}/preview`;
  const menu = (running || state === "ending") && (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" size="icon" aria-label="More actions">
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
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
            {hasResults && (
              <Button asChild variant="secondary" size="icon" aria-label="See analytics">
                <Link href={`/b/analytics?campaign=${c.id}`}>
                  <Analytics />
                </Link>
              </Button>
            )}
            <Button asChild variant="secondary" size="icon" aria-label="View as creator">
              <Link href={previewHref}>
                <Eye />
              </Link>
            </Button>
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

        {/* Phones: the artwork as a proper picture above the title (wide screens show it in the
            side card), not a logo-sized square. */}
        <CampaignBanner banner={c.banner} className="rounded-card @3xl/campaign:hidden" />
        <div className="flex flex-col gap-4 @3xl/campaign:flex-row @3xl/campaign:items-start @3xl/campaign:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex min-w-0 flex-col gap-2">
              <h1 className="text-page font-bold tracking-[-0.025em] text-balance">{c.title}</h1>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant={BADGE[state].variant}>
                  {BADGE[state].label}
                  {state === "refunding" && refund !== null && ` ${formatUSD(refund)}`}
                </Badge>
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
            {hasResults && (
              <Button asChild variant="secondary">
                <Link href={`/b/analytics?campaign=${c.id}`}>
                  <Analytics />
                  See analytics
                </Link>
              </Button>
            )}
            <Button asChild variant="secondary">
              <Link href={previewHref}>
                <Eye />
                View as creator
              </Link>
            </Button>
            {canEdit && (
              <Button asChild variant="secondary">
                <Link href={editHref}>
                  <Pencil />
                  Edit
                </Link>
              </Button>
            )}
            {menu}
          </div>
        </div>

        {/* Phones: the budget, then the one money action, full width (design review 1A, 1C). */}
        <div className="flex flex-col gap-3 @3xl/campaign:hidden">
          {funded && <BudgetMeter spentCents={spentCents} budgetCents={money.budgetCents} />}
        </div>
      </div>

      {/* The one money action lives in the top bar, always in reach (Add budget, Fund, Finish ending). */}
      {primary && <HeaderAction>{primary}</HeaderAction>}

      {showTabs && (
        <StickyTabs>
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
        </StickyTabs>
      )}

      {current === "details" && (
        <div className="grid grid-cols-1 gap-5 @4xl/campaign:grid-cols-[minmax(0,1fr)_20rem] @4xl/campaign:items-start">
          <Details data={data} />
          {/* The artwork, then the money at a glance: what's left, the meter, where it went. */}
          <aside className="hidden flex-col rounded-card bg-card p-1 @3xl/campaign:flex @4xl/campaign:sticky @4xl/campaign:top-20">
            {/* The artwork as creators see it on Discover, with the same chip. */}
            <CampaignBanner banner={c.banner} className="rounded-thumb">
              <Badge className="absolute top-3 left-3 bg-black/55 text-white backdrop-blur-sm">
                Paid from {formatCompact(easiestFirstPayoutViews(c))} views
              </Badge>
            </CampaignBanner>
            {funded ? (
              <div className="flex flex-col gap-4 px-4 pt-4 pb-4">
                <div className="flex flex-col gap-0.5">
                  <p className="text-small text-muted-foreground">Budget left</p>
                  <p className="text-stat font-bold tabular-nums">{formatUSD(money.leftCents)}</p>
                </div>
                <BudgetMeter spentCents={spentCents} budgetCents={money.budgetCents} />
                <dl className="flex flex-col gap-2.5 border-t border-hairline pt-4 text-small">
                  <MoneyRow label="Paid out" value={formatUSD(money.paidOutCents)} />
                  <MoneyRow label="Owed to creators" value={formatUSD(money.owedCents)} />
                  <MoneyRow label="Creators" value={formatCompact(data.creatorCount)} />
                </dl>
              </div>
            ) : (
              <div className="flex flex-col gap-0.5 px-4 pt-4 pb-4">
                <p className="text-small text-muted-foreground">Budget</p>
                <p className="text-stat font-bold tabular-nums">{formatUSD(money.budgetCents)}</p>
              </div>
            )}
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
            <Button variant="secondary" onClick={() => setDialog(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                setState("paused");
                setDialog(null);
                toast.success("Campaign paused");
              }}
            >
              Pause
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
          toast.success("Refund requested", { description: "It comes to your credit in Billing after review." });
        }}
      />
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

const MEDAL_COLOUR = ["text-[#d9a400]", "text-[#9aa3ad]", "text-[#b8743c]"];

function Creators({ data }: { data: BrandCampaignPageData }) {
  if (data.creators.length === 0) {
    return <p className="rounded-card bg-card px-4 py-10 text-center text-body text-muted-foreground">No creators yet.</p>;
  }
  const top = data.creators.filter((p) => p.earnedCents > 0 || p.views > 0).slice(0, 3);
  const posting = data.creators.filter((p) => p.clips > 0).length;
  const clips = data.creators.reduce((sum, p) => sum + p.clips, 0);
  const views = data.creators.reduce((sum, p) => sum + p.views, 0);
  return (
    <div className="flex flex-col gap-4">
      {/* Who's actually working for this campaign: the top three, with their best clip (it opens in
          Submissions). Mirrors "Top clippers" on the creator page. Narrow screens scroll it sideways. */}
      {top.length > 0 && (
        <ol className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 md:mx-0 md:px-0 @4xl/campaign:grid @4xl/campaign:grid-cols-3 @4xl/campaign:overflow-visible">
          {top.map((p, i) => (
            <li key={p.handle} className="w-[min(80%,19rem)] shrink-0 snap-start @4xl/campaign:w-auto">
              <Link
                href={`/b/campaigns/${encodeURIComponent(data.item.campaign.id)}?tab=submissions&status=${p.bestClip?.status ?? "pending"}&q=${encodeURIComponent(p.handle)}`}
                className="group flex h-full gap-3 rounded-card bg-card p-2 transition-transform duration-200 ease-out outline-none hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                {/* Their best clip, whole: TikTok covers are 9:16, so the cover stands tall at the
                    side instead of being cropped into a wide box (like the review cards). */}
                <span
                  className="relative flex aspect-[9/16] w-[5.5rem] shrink-0 items-end overflow-hidden rounded-thumb p-1.5"
                  style={{ backgroundImage: `linear-gradient(160deg, hsl(${p.bestClip?.coverHue ?? 260} 55% 45%), hsl(${(p.bestClip?.coverHue ?? 260) + 40} 60% 20%))` }}
                >
                  <Badge className="h-5 bg-black/55 px-1.5 text-fine text-white backdrop-blur-sm tabular-nums">
                    {formatCompact(p.bestClip?.views ?? 0)}
                  </Badge>
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1 py-1 pr-1">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="relative shrink-0">
                      <UserAvatar user={{ name: p.handle, image: p.image }} className="size-8" />
                      <span className="absolute -right-1.5 -bottom-1 flex size-4.5 items-center justify-center rounded-full bg-card shadow-[0_1px_3px_rgb(0_0_0/0.18)]">
                        <Medal weight="fill" className={cn("size-3", MEDAL_COLOUR[i])} aria-label={`Rank ${i + 1}`} />
                      </span>
                    </span>
                    <span className="truncate text-small font-semibold">@{p.handle}</span>
                  </span>
                  <span className="mt-2 text-subhead leading-6 font-bold text-success tabular-nums">{formatUSD(p.earnedCents)}</span>
                  <span className="truncate text-caption text-muted-foreground tabular-nums">
                    {formatCompact(p.views)} views · {p.clips} clip{p.clips === 1 ? "" : "s"}
                  </span>
                  <span className="mt-auto line-clamp-2 pt-2 text-caption text-muted-foreground">
                    <span className="font-medium text-foreground">Best:</span> {p.bestClip?.title}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
      <p className="text-small text-muted-foreground tabular-nums">
        <span className="font-semibold text-foreground">{formatCompact(data.creatorCount)}</span> creators ·{" "}
        <span className="font-semibold text-foreground">{formatCompact(posting)}</span> posting ·{" "}
        <span className="font-semibold text-foreground">{formatCompact(clips > 0 ? Math.round(views / clips) : 0)}</span> average views per clip
      </p>
    <ul className="flex flex-col divide-y divide-hairline rounded-card bg-card px-4 sm:px-5">
      {data.creators.map((p) => (
        <li key={p.handle} className="flex items-center gap-3 py-3.5">
          {/* Their TikTok photo once they've linked TikTok; the gradient until then. */}
          <UserAvatar user={{ name: p.handle, image: p.image }} className="size-10" />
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
    </div>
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
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={() => onConfirm(refundCents)}>
            End and refund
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
      {/* Where the money goes (PRODUCT.md 2026-12-08): Billing credit, after review. */}
      <p className="-mt-2 text-small text-muted-foreground">
        Comes to your credit in{" "}
        <Link href="/b/billing" className="font-medium text-foreground underline-offset-4 hover:underline">
          Billing
        </Link>{" "}
        after review, within 5 business days.
      </p>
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
