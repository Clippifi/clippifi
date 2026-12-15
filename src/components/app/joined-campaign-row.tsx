import Link from "next/link";
import { Progress } from "@/components/animate-ui/components/radix/progress";
import { CampaignBanner } from "@/components/app/campaign-banner";
import { LoadingImage, LoadingText } from "@/components/app/loadable";
import { PlatformIcons } from "@/components/app/platform-icons";
import { bestRateCents, budgetUsedPercent, ratesDiffer } from "@/lib/campaign-math";
import { formatRate, formatUSD, formatUSDCompact } from "@/lib/format";
import type { Campaign } from "@/lib/sample-data";
import { cn } from "@/lib/utils";

// A campaign the creator joined, for creator Home's grid: a wide banner inside the shared card inset,
// what it pays, its title, how much of its budget is used, and what this creator earned from it
// (plain text: the only colour on a card is a status). The whole card opens the campaign.
export function JoinedCampaignCard({ campaign, earnedCents }: { campaign: Campaign; earnedCents: number }) {
  const pct = budgetUsedPercent(campaign);
  return (
    <article className="relative flex h-full flex-col gap-3 rounded-card bg-surface p-inset transition-transform duration-200 ease-out has-[a[data-card-link]:focus-visible]:ring-2 has-[a[data-card-link]:focus-visible]:ring-focus/50 hover:-translate-y-0.5">
      <LoadingImage className="rounded-media">
        <CampaignBanner banner={campaign.banner} className="w-full rounded-media" />
      </LoadingImage>
      <div className="flex min-w-0 flex-1 flex-col gap-2 px-2.5 pb-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <LoadingImage className="rounded-full">
            <PlatformIcons platforms={campaign.platforms} />
          </LoadingImage>
          <LoadingText className="truncate text-caption text-muted tabular-nums">
            {campaign.brand.name} · {ratesDiffer(campaign) ? "up to " : ""}
            {formatRate(bestRateCents(campaign), "short")}
          </LoadingText>
        </div>
        <Link href={`/c/campaigns/${campaign.id}`} data-card-link className="truncate text-subhead font-semibold outline-none after:absolute after:inset-0 after:rounded-card">
          <LoadingText>{campaign.title}</LoadingText>
        </Link>
        <div className="mt-auto flex flex-col gap-2 pt-1">
          <div className="flex items-baseline justify-between gap-3 text-small tabular-nums">
            <LoadingText className="text-muted">
              <span className="font-medium text-foreground">{formatUSDCompact(campaign.spentCents)}</span> of {formatUSDCompact(campaign.budgetCents)} used
            </LoadingText>
            <LoadingText className="text-muted">
              Earned <span className={cn("font-semibold", earnedCents > 0 ? "text-foreground" : "text-muted")}>{formatUSD(earnedCents)}</span>
            </LoadingText>
          </div>
          <LoadingImage className="rounded-full">
            <Progress tone="brand" value={pct > 0 ? Math.max(pct, 3) : 0} aria-label="Campaign budget used" />
          </LoadingImage>
        </div>
      </div>
    </article>
  );
}
