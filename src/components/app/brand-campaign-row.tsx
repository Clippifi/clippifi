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
  // Every row opens the campaign's page, drafts saved on this device included (they're shown from
  // this device until the engine stores drafts).
  const href = `/b/campaigns/${campaign.id}`;
  const rates = brandRates(campaign);

  const funded = status !== "draft" && status !== "awaiting_payment";

  return (
    // Compact, like the reference list: a small inset thumbnail, then what it is and how its
    // budget is going, then its numbers and the one next step on the right. Narrow cards
    // (phones) stack: thumbnail full width, details, then numbers and action. Keyed to the
    // card's own width, so it fits on Home and Campaigns alike.
    <div className="@container/row">
      {/* The whole card opens the campaign: the title's link stretches over it, and hovering lifts
          it like the campaign cards on Discover. The buttons sit above that link and keep their own jobs. */}
      <article className="relative flex flex-col gap-3 rounded-card bg-card p-3 transition-transform duration-200 ease-out has-[a[data-card-link]:focus-visible]:ring-3 has-[a[data-card-link]:focus-visible]:ring-ring/50 hover:-translate-y-0.5 @xl/row:flex-row @xl/row:items-center @xl/row:gap-4">
        <div className="shrink-0 @xl/row:w-40 @4xl/row:w-44">
          <CampaignBanner banner={campaign.banner} className="rounded-thumb" />
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-2 px-1 @xl/row:px-0">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <Badge variant={STATUS[status].variant}>{STATUS[status].label}</Badge>
            <PlatformIcons platforms={campaign.platforms} />
            {/* The brand's own rates (what creators are paid, before our fee). */}
            <span className="text-caption text-muted-foreground tabular-nums">
              {rates.map(({ platform, rate }) => `${PLATFORM_NAME[platform]} ${formatRate(rate.rateCents, "short")}`).join(" · ")}
            </span>
          </div>
          <Link href={href} data-card-link className="truncate text-body font-semibold tracking-[-0.01em] outline-none after:absolute after:inset-0 after:rounded-card">
            {campaign.title}
          </Link>
          {funded ? (
            <BudgetMeter spentCents={campaign.spentCents} budgetCents={campaign.budgetCents} className="max-w-sm" />
          ) : (
            <p className="text-small text-muted-foreground tabular-nums">
              {local ? (local.fund ? "Ready to fund" : "Unfinished") : `${formatUSDCompact(campaign.budgetCents)} budget`}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-4 px-1 @xl/row:shrink-0 @xl/row:justify-end @xl/row:px-0 [&>a]:shrink-0">
          {funded && (
            <dl className="flex items-center gap-3 text-caption text-muted-foreground tabular-nums">
              <Stat icon={<User />} label="creators" value={formatCompact(campaign.creators)} />
              <Stat icon={<Clapperboard />} label="clips" value={formatCompact(clips)} />
              <Stat icon={<Eye />} label="views" value={formatCompact(views)} />
            </dl>
          )}
          {local ? (
            // Like the reference's draft row: Edit back into the wizard, Fund straight to payment.
            <div className="relative z-10 ml-auto flex gap-2">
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
            <div className="relative z-10 ml-auto">
              <NextStep status={status} toReview={toReview} href={href} campaignId={campaign.id} />
            </div>
          )}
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
