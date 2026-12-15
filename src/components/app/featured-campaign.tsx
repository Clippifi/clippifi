import Link from "next/link";
import { BrandMark } from "@/components/app/campaign-card";
import { LoadingImage } from "@/components/app/loadable";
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
    <LoadingImage className="h-full rounded-card">
      <Link
        href={`/c/campaigns/${campaign.id}`}
        className="group relative flex aspect-[5/4] h-full flex-col justify-end overflow-hidden rounded-card p-4 text-white outline-none focus-visible:ring-2 focus-visible:ring-focus/50 sm:aspect-video md:aspect-auto md:min-h-[460px] md:p-10 lg:min-h-[500px] lg:p-12"
        style={{ backgroundImage: `linear-gradient(135deg, ${campaign.banner.from} 0%, ${campaign.banner.to} 100%)` }}
      >
        <div className="relative flex max-w-xl flex-col gap-2.5 sm:gap-3">
          <span className="flex items-center gap-2 text-fine font-medium text-white/85 sm:text-caption">
            <BrandMark hue={campaign.brand.hue} className="ring-2 ring-white/30" />
            {campaign.brand.name}
            {campaign.brand.verified && <VerifiedBadge />}
          </span>
          <h2 className="text-subhead leading-[1.625rem] font-semibold text-balance sm:text-hero sm:leading-9 md:text-hero md:leading-10 lg:text-hero lg:leading-[2.625rem]">
            {campaign.title}
          </h2>
          <p className="text-caption leading-[1.1875rem] text-white/80 tabular-nums sm:text-body sm:leading-[1.375rem]">
            {campaign.types.map((t) => TYPE_LABEL[t]).join(" · ")} · <span className="font-semibold text-white">{ratesDiffer(campaign) ? "Up to " : ""}{formatRate(bestRateCents(campaign))}</span> ·{" "}
            {formatUSDCompact(campaign.spentCents)} / {formatUSDCompact(campaign.budgetCents)}
          </p>
          <span className="mt-1 inline-flex h-9 w-fit items-center rounded-full bg-white px-4 text-small font-medium sm:h-10 sm:px-5 sm:text-body text-[#252525] transition-transform duration-150 group-active:scale-[0.97]">
            View campaign
          </span>
        </div>
      </Link>
    </LoadingImage>
  );
}
