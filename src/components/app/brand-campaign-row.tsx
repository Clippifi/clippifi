import Link from "next/link";
import { BudgetMeter } from "@/components/app/budget-meter";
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
  const { campaign, status, clips, views } = item;
  const href = local ? local.edit : `/b/campaigns/${campaign.id}`;
  const rates = brandRates(campaign);

  return (
    // The campaign's banner is part of the card, flush on its left: a third of the card on phones
    // and tablets, a quarter on wide screens, always the card's full height. Everything else sits
    // beside it.
    <article className="flex overflow-hidden rounded-card bg-card">
      <Link href={href} aria-hidden tabIndex={-1} className="w-1/3 min-w-28 shrink-0 lg:w-1/4">
        <CampaignBanner banner={campaign.banner} className="aspect-auto size-full" />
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
          <div className="flex flex-wrap items-center justify-between gap-3 @[34rem]:justify-end">
            {status !== "draft" && status !== "awaiting_payment" && (
              <dl className="flex items-center gap-3 text-caption text-muted-foreground tabular-nums">
                <Stat icon={<User />} label="creators" value={formatCompact(campaign.creators)} />
                <Stat icon={<Clapperboard />} label="clips" value={formatCompact(clips)} />
                <Stat icon={<Eye />} label="views" value={formatCompact(views)} />
              </dl>
            )}
            {local ? (
              // Like the reference's draft row (50.png): Edit back into the wizard, Fund straight to payment.
              <div className="flex gap-2">
                <Button variant="secondary" asChild className="shrink-0">
                  <Link href={local.edit}>Edit</Link>
                </Button>
                {local.fund && (
                  <Button variant="brand" asChild className="shrink-0">
                    <Link href={local.fund}>Fund campaign</Link>
                  </Button>
                )}
              </div>
            ) : (
              <NextStep status={status} toReview={toReview} href={href} />
            )}
          </div>
        </div>
      </div>
    </article>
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

export function NextStep({ status, toReview, href }: { status: BrandCampaignStatus; toReview: number; href: string }) {
  if (status === "draft") {
    return (
      <Button variant="brand" asChild className="shrink-0">
        <Link href={`${href}/fund`}>Fund campaign</Link>
      </Button>
    );
  }
  if (status === "awaiting_payment") {
    return (
      <Button variant="secondary" asChild className="shrink-0">
        <Link href={`${href}/fund`}>Check payment</Link>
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
