import Link from "next/link";
import { BudgetMeter } from "@/components/app/budget-meter";
import { CampaignBanner } from "@/components/app/campaign-banner";
import { PlatformIcons } from "@/components/app/platform-icons";
import { Clapperboard, Eye } from "@/components/icons";
import { bestRateCents, ratesDiffer } from "@/lib/campaign-math";
import { formatCompact, formatRate, formatUSD } from "@/lib/format";
import type { Campaign } from "@/lib/sample-data";

// A campaign the creator joined, built like the brand's campaign card (BrandCampaignRow) so both
// sides read the same: banner, what it pays, how its budget is going, then the creator's own
// numbers and what they earned from it. The whole card opens the campaign.
export function JoinedCampaignRow({ campaign, clips, views, earnedCents }: { campaign: Campaign; clips: number; views: number; earnedCents: number }) {
  return (
    <div className="@container/row">
      <article className="relative flex flex-col gap-3 rounded-card bg-card p-3 transition-transform duration-200 ease-out has-[a[data-card-link]:focus-visible]:ring-2 has-[a[data-card-link]:focus-visible]:ring-ring/50 hover:-translate-y-0.5 @xl/row:flex-row @xl/row:items-center @xl/row:gap-4">
        <div className="shrink-0 @xl/row:w-40 @4xl/row:w-44">
          <CampaignBanner banner={campaign.banner} className="rounded-thumb" />
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-2 px-1 @xl/row:px-0">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <PlatformIcons platforms={campaign.platforms} />
            <span className="text-caption text-muted-foreground tabular-nums">
              {campaign.brand.name} · {ratesDiffer(campaign) ? "up to " : ""}
              {formatRate(bestRateCents(campaign), "short")}
            </span>
          </div>
          <Link
            href={`/c/campaigns/${campaign.id}`}
            data-card-link
            className="truncate text-body font-semibold tracking-[-0.01em] outline-none after:absolute after:inset-0 after:rounded-card"
          >
            {campaign.title}
          </Link>
          <BudgetMeter spentCents={campaign.spentCents} budgetCents={campaign.budgetCents} className="max-w-sm" />
        </div>

        <div className="flex items-center justify-between gap-4 px-1 @xl/row:shrink-0 @xl/row:justify-end @xl/row:px-0">
          <dl className="flex items-center gap-3 text-caption text-muted-foreground tabular-nums">
            <div className="flex items-center gap-1 [&_svg]:size-3.5">
              <Clapperboard />
              <dt className="sr-only">clips</dt>
              <dd>{formatCompact(clips)}</dd>
            </div>
            <div className="flex items-center gap-1 [&_svg]:size-3.5">
              <Eye />
              <dt className="sr-only">views</dt>
              <dd>{formatCompact(views)}</dd>
            </div>
          </dl>
          <p className="ml-auto text-right">
            <span className="block text-fine text-muted-foreground">Earned</span>
            <span className="text-body font-bold text-success tabular-nums">{formatUSD(earnedCents)}</span>
          </p>
        </div>
      </article>
    </div>
  );
}
