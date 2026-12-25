"use client";

import Link from "next/link";
import { Progress } from "@/components/animate-ui/components/radix/progress";
import { LoadingButton, LoadingImage, LoadingText } from "@/components/app/loadable";
import { useQueryHref } from "@/hooks/use-query-href";
import { CampaignBanner } from "@/components/app/campaign-banner";
import { PlatformIcons } from "@/components/app/platform-icons";
import { Clapperboard, Eye, User } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { brandRates, budgetUsedPercent } from "@/lib/campaign-math";
import { cn } from "@/lib/utils";
import { formatCompact, formatRate, formatUSDCompact } from "@/lib/format";
import type { BrandCampaign, BrandCampaignStatus } from "@/lib/sample-brand";

export const STATUS: Record<BrandCampaignStatus, { label: string; variant: "success" | "warning" | "secondary" | "outline" | "info" }> = {
  awaiting_payment: { label: "Waiting for payment", variant: "info" },
  live: { label: "Live", variant: "success" },
  paused: { label: "Paused", variant: "warning" },
  draft: { label: "Draft", variant: "outline" },
  ended: { label: "Ended", variant: "secondary" },
};

const PLATFORM_NAME = { tiktok: "TikTok", instagram: "Instagram", youtube: "YouTube" } as const;

// One of the brand's campaigns: what it is, how its budget is going, and the one next step
// (fund a draft, review waiting clips, or open it). The Campaigns list (list or grid view).
/** A draft kept on this device (the wizard's ?draft= id) until the engine stores drafts (E2). */
export type LocalDraftLinks = { edit: string; fund: string | null };

export function BrandCampaignRow({ item, toReview = 0, local, layout = "list" }: { item: BrandCampaign; toReview?: number; local?: LocalDraftLinks; layout?: "list" | "grid" }) {
  const withQuery = useQueryHref();
  const { campaign, status, clips, views } = item;
  // Every card opens the campaign's page, drafts saved on this device included (they're shown from
  // this device until the engine stores drafts).
  const href = `/b/campaigns/${campaign.id}`;
  const rates = brandRates(campaign);
  const funded = status !== "draft" && status !== "awaiting_payment";
  const pct = funded ? budgetUsedPercent(campaign) : 0;
  // List: the thumbnail fills the card's height on the left, inside the inset (once the card is wide
  // enough; narrow cards and the grid put it on top). Every state has the same height, so cards line up.
  const row = layout === "list";

  return (
    <div className="@container/row h-full">
      {/* The whole card opens the campaign: the title's link stretches over it, and hovering lifts
          it like the campaign cards on Discover. The buttons sit above that link and keep their own jobs. */}
      <article
        className={cn(
          "relative flex h-full flex-col gap-3 rounded-card bg-surface p-inset transition-transform duration-200 ease-out has-[a[data-card-link]:focus-visible]:ring-2 has-[a[data-card-link]:focus-visible]:ring-focus/50 hover:-translate-y-0.5",
          row && "@xl/row:h-55 @xl/row:flex-row @xl/row:gap-4",
        )}
      >
        <LoadingImage className={cn("shrink-0 rounded-media", row && "@xl/row:h-full")}>
          <CampaignBanner banner={campaign.banner} className={cn("w-full rounded-media", row && "@xl/row:h-full @xl/row:w-auto")} />
        </LoadingImage>

        <div className={cn("flex min-w-0 flex-1 flex-col gap-2 px-2.5 pb-2.5", row && "@xl/row:px-0 @xl/row:py-3 @xl/row:pr-3")}>
          {/* Top: what kind of campaign, and its numbers. */}
          <div className={cn("flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1", row && "@xl/row:flex-nowrap")}>
            <div className="flex min-w-0 items-center gap-2">
              <LoadingButton>
                <Badge variant={STATUS[status].variant}>{STATUS[status].label}</Badge>
              </LoadingButton>
              <LoadingImage className="rounded-full">
                <PlatformIcons platforms={campaign.platforms} />
              </LoadingImage>
              {/* The brand's own rates (what creators are paid, before our fee). */}
              <LoadingText className="truncate text-caption text-muted tabular-nums">
                {rates.map(({ platform, rate }) => `${PLATFORM_NAME[platform]} ${formatRate(rate.rateCents, "short")}`).join(" · ")}
              </LoadingText>
            </div>
            {/* On every card, funded or not: a dash until there's a number. */}
            <LoadingImage className={cn("shrink-0 basis-full rounded-md", row && "@xl/row:basis-auto")}>
              <dl className={cn("flex shrink-0 basis-full items-center gap-3 text-caption text-muted tabular-nums", row && "@xl/row:basis-auto")}>
                <Stat icon={<User />} label="creators" value={funded ? formatCompact(campaign.creators) : "—"} />
                <Stat icon={<Clapperboard />} label="clips" value={funded ? formatCompact(clips) : "—"} />
                <Stat icon={<Eye />} label="views" value={funded ? formatCompact(views) : "—"} />
              </dl>
            </LoadingImage>
          </div>

          <Link href={href} data-card-link className="truncate text-subhead font-semibold outline-none after:absolute after:inset-0 after:rounded-card">
            <LoadingText>{campaign.title}</LoadingText>
          </Link>

          {/* Bottom, pinned: the budget over a full-width bar (an empty track before funding, so every
              card lines up), and the one next step on the right. */}
          <div className={cn("mt-auto flex flex-col gap-3 pt-2", row && "@xl/row:flex-row @xl/row:items-end @xl/row:gap-4")}>
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <LoadingText as="p" className="text-small whitespace-nowrap text-muted tabular-nums">
                {local && !local.fund ? (
                  "—"
                ) : (
                  <>
                    <span className="font-medium text-foreground">{formatUSDCompact(funded ? campaign.spentCents : 0)}</span> / {formatUSDCompact(campaign.budgetCents)}
                  </>
                )}
              </LoadingText>
              <LoadingImage className="rounded-full">
                <Progress tone="brand" value={pct > 0 ? Math.max(pct, 3) : 0} aria-label="Budget paid out" />
              </LoadingImage>
            </div>
            {/* List: a fixed-width slot, so every card's bar has the same length. Grid: under the bar, right. */}
            <div className={cn("relative z-10 flex shrink-0 justify-end", row && "@xl/row:w-56")}>
              {local ? (
                // Like the reference's draft row: Edit back into the wizard, Fund straight to payment.
                <div className="flex gap-2">
                  <Button variant="secondary" asChild className="shrink-0">
                    <Link href={local.edit}>Edit</Link>
                  </Button>
                  {local.fund && (
                    <Button variant="brand" asChild className="shrink-0">
                      <Link href={withQuery(local.fund)}>Fund campaign</Link>
                    </Button>
                  )}
                </div>
              ) : (
                <LoadingButton>
                  <NextStep status={status} toReview={toReview} href={href} campaignId={campaign.id} />
                </LoadingButton>
              )}
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-1 [&_svg]:size-3.5">
      {icon}
      <dt className="sr-only">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export function NextStep({ status, toReview, href, campaignId }: { status: BrandCampaignStatus; toReview: number; href: string; campaignId: string }) {
  const withQuery = useQueryHref();
  if (status === "draft") {
    // Same as a draft saved from the wizard: Edit back into it, Fund straight to payment.
    return (
      <div className="flex gap-2">
        <Button variant="secondary" asChild className="shrink-0">
          <Link href={`/b/campaigns/new?campaign=${encodeURIComponent(campaignId)}`}>Edit</Link>
        </Button>
        <Button variant="brand" asChild className="shrink-0">
          <Link href={withQuery(`?fund=${campaignId}`)}>Fund campaign</Link>
        </Button>
      </div>
    );
  }
  if (status === "awaiting_payment") {
    return (
      <Button variant="secondary" asChild className="shrink-0">
        <Link href={withQuery(`?fund=${campaignId}`)}>Check payment</Link>
      </Button>
    );
  }
  if (toReview > 0) {
    return (
      <Button asChild className="shrink-0">
        <Link href="/b/submissions">Review {toReview}</Link>
      </Button>
    );
  }
  return (
    <Button variant="secondary" asChild className="shrink-0">
      <Link href={href}>View</Link>
    </Button>
  );
}
