"use client";

import Link from "next/link";
import { BudgetMeter } from "@/components/app/budget-meter";
import { useQueryHref } from "@/hooks/use-query-href";
import { CampaignBanner } from "@/components/app/campaign-banner";
import { PlatformIcons } from "@/components/app/platform-icons";
import { Clapperboard, Eye, User } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { brandRates } from "@/lib/campaign-math";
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
// (fund a draft, review waiting clips, or open it). Used on brand Home and the Campaigns list.
/** A draft kept on this device (the wizard's ?draft= id) until the engine stores drafts (E2). */
export type LocalDraftLinks = { edit: string; fund: string | null };

export function BrandCampaignRow({ item, toReview = 0, local }: { item: BrandCampaign; toReview?: number; local?: LocalDraftLinks }) {
  const withQuery = useQueryHref();
  const { campaign, status, clips, views } = item;
  const href = local ? local.edit : `/b/campaigns/${campaign.id}`;
  const rates = brandRates(campaign);

  return (
    // The campaign's banner is part of the card. A narrow card (phones) stacks: the banner full
    // width on top at 16:9, so the thumbnail shows whole, then the details and a full-width action.
    // A wide card puts the banner flush on its left, a third (a quarter on wide screens) at full
    // height. Keyed to the card's own width, so it fits on Home and Campaigns alike.
    <div className="@container/row">
      <article className="flex flex-col overflow-hidden rounded-card bg-card @xl/row:flex-row">
      <Link href={href} aria-hidden tabIndex={-1} className="shrink-0 @xl/row:w-1/3 @xl/row:min-w-28 @4xl/row:w-1/4">
        <CampaignBanner banner={campaign.banner} className="@xl/row:aspect-auto @xl/row:size-full" />
      </Link>

      <div className="@container flex min-w-0 flex-1 flex-col gap-3 p-4 sm:p-5">
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={STATUS[status].variant}>{STATUS[status].label}</Badge>
            <PlatformIcons platforms={campaign.platforms} />
          </div>
          <Link href={href} className="line-clamp-2 text-subhead leading-6 font-semibold tracking-[-0.01em] hover:underline">
            {campaign.title}
          </Link>
          {/* The brand's own rates (what creators are paid, before our fee). */}
          <p className="text-caption text-muted-foreground tabular-nums">
            {rates.map(({ platform, rate }) => `${PLATFORM_NAME[platform]} ${formatRate(rate.rateCents, "short")}`).join(" · ")}
          </p>
        </div>

        <div className="mt-auto flex flex-col gap-3 @[34rem]:flex-row @[34rem]:items-end @[34rem]:justify-between">
          <div className="min-w-0 flex-1 @[34rem]:max-w-md">
            {status === "draft" || status === "awaiting_payment" ? (
              <p className="text-small text-muted-foreground">
                {local ? (
                  local.fund ? "Ready to fund. You choose the budget there." : "Unfinished. Edit to pick up where you left off."
                ) : (
                  <>
                    Budget: <span className="font-semibold text-foreground tabular-nums">{formatUSDCompact(campaign.budgetCents)}</span>.{" "}
                    {status === "draft" ? "Fund it to go live." : "Goes live as soon as your transfer lands."}
                  </>
                )}
              </p>
            ) : (
              <BudgetMeter spentCents={campaign.spentCents} budgetCents={campaign.budgetCents} />
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 @[34rem]:justify-end [&>a]:w-full @[34rem]:[&>a]:w-auto">
            {status !== "draft" && status !== "awaiting_payment" && (
              <dl className="flex items-center gap-3 text-caption text-muted-foreground tabular-nums">
                <Stat icon={<User />} label="creators" value={formatCompact(campaign.creators)} />
                <Stat icon={<Clapperboard />} label="clips" value={formatCompact(clips)} />
                <Stat icon={<Eye />} label="views" value={formatCompact(views)} />
              </dl>
            )}
            {local ? (
              // Like the reference's draft row (50.png): Edit back into the wizard, Fund straight to payment.
              <div className="flex w-full gap-2 @[34rem]:w-auto">
                <Button variant="secondary" asChild className="shrink-0">
                  <Link href={local.edit}>Edit</Link>
                </Button>
                {local.fund && (
                  <Button variant="brand" asChild className="flex-1 @[34rem]:flex-none">
                    <Link href={withQuery(local.fund)}>Fund campaign</Link>
                  </Button>
                )}
              </div>
            ) : (
              <NextStep status={status} toReview={toReview} href={href} campaignId={campaign.id} />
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
    return (
      <Button variant="brand" asChild className="shrink-0">
        <Link href={withQuery(`?fund=${campaignId}`)}>Fund campaign</Link>
      </Button>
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
