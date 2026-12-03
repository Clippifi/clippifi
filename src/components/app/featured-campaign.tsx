import Link from "next/link";
import { BrandMark } from "@/components/app/campaign-card";
import { VerifiedBadge } from "@/components/icons";
import { formatRate, formatUSDCompact } from "@/lib/format";
import { bestRateCents, ratesDiffer } from "@/lib/campaign-math";
import type { Campaign } from "@/lib/sample-data";

const TYPE_LABEL = { clipping: "Clipping", ugc: "UGC", sound: "Sound", logo: "Logo" } as const;

// One featured campaign: a slide in the featured carousel at the top of Discover. Landscape on
// phones (5:4) and small tablets (16:9), like the banners brands upload; a fixed height from md
// up. A long title makes the slide taller rather than being cut off.
export function FeaturedCampaign({ campaign }: { campaign: Campaign }) {
  return (
    <Link
      href={`/c/campaigns/${campaign.id}`}
      className="group relative flex aspect-[5/4] h-full flex-col justify-end overflow-hidden rounded-card p-5 text-white outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:aspect-video sm:p-8 md:aspect-auto md:min-h-[460px] md:p-10 lg:min-h-[500px] lg:p-12"
      style={{ backgroundImage: `linear-gradient(135deg, ${campaign.banner.from} 0%, ${campaign.banner.to} 100%)` }}
    >
      <div className="relative flex max-w-xl flex-col gap-2.5 sm:gap-3">
        <span className="flex items-center gap-2 text-fine font-medium text-white/85 sm:text-caption">
          <BrandMark hue={campaign.brand.hue} className="ring-2 ring-white/30" />
          {campaign.brand.name}
          {campaign.brand.verified && <VerifiedBadge />}
        </span>
        <h2 className="text-[1.25rem] leading-[1.625rem] font-bold tracking-[-0.02em] text-balance sm:text-[1.875rem] sm:leading-9 md:text-[2.125rem] md:leading-10 lg:text-[2.25rem] lg:leading-[2.625rem]">
          {campaign.title}
        </h2>
        <p className="text-caption leading-[1.1875rem] text-white/80 tabular-nums sm:text-body sm:leading-[1.375rem]">
          {campaign.types.map((t) => TYPE_LABEL[t]).join(" · ")} · <span className="font-semibold text-brand">{ratesDiffer(campaign) ? "Up to " : ""}{formatRate(bestRateCents(campaign))}</span> ·{" "}
          {formatUSDCompact(campaign.spentCents)} / {formatUSDCompact(campaign.budgetCents)}
        </p>
        <span className="mt-1 inline-flex h-9 w-fit items-center rounded-full bg-white px-4 text-small font-medium sm:h-10 sm:px-5 sm:text-body text-[#252525] transition-transform duration-150 group-active:scale-[0.97]">
          View campaign
        </span>
      </div>
    </Link>
  );
}
