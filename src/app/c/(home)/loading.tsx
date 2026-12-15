import { CampaignCard } from "@/components/app/campaign-card";
import { CardRail } from "@/components/app/card-rail";
import { IconTile } from "@/components/app/icon-tile";
import { TikTokIcon } from "@/components/app/platform-icons";
import { JoinedCampaignRow } from "@/components/app/joined-campaign-row";
import { LoadingButton, LoadingImage, LoadingProvider, LoadingText } from "@/components/app/loadable";
import { MoneyHero } from "@/components/app/money-hero";
import { SampleNotice } from "@/components/app/sample-notice";
import { SectionTitle } from "@/components/app/section-title";
import { COMPACT, DOLLARS, StatTile, StatTiles } from "@/components/app/stat-tile";
import { Clapperboard, Eye, Megaphone, Wallet } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { PLACEHOLDER_CREATOR_SUMMARY as s, PLACEHOLDER_FOR_YOU, PLACEHOLDER_JOINED } from "@/lib/placeholders";

// Creator Home while it loads: the page's own parts in loading mode (DESIGN.md → Loading).
export default function Loading() {
  return (
    <LoadingProvider>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2 pt-2">
          <LoadingText as="h1" className="text-page font-semibold">
            Good morning, Ada
          </LoadingText>
          <SampleNotice />
        </div>

        <section className="flex flex-col gap-4 rounded-card bg-surface p-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <LoadingImage className="rounded-xl">
              <IconTile className="bg-[#161616] text-white">
                <TikTokIcon />
              </IconTile>
            </LoadingImage>
            <div className="min-w-0 flex-1">
              <LoadingText as="h2" className="text-subhead leading-6 font-semibold">
                Connect your TikTok to start earning
              </LoadingText>
            </div>
          </div>
          <LoadingButton className="w-full sm:w-fit">
            <Button variant="brand" className="w-full sm:w-auto">
              Connect TikTok
            </Button>
          </LoadingButton>
        </section>

        <MoneyHero
          label="Lifetime earned"
          cents={s.lifetimeCents}
          action={
            <Button variant="brand" className="w-full sm:w-auto">
              <Wallet />
              Withdraw $105.00
            </Button>
          }
        >
          {/* Colours mean something: money yellow, views blue; plain counts stay grey. */}
          <StatTiles>
            <StatTile backdrop={<Wallet />} backdropColor="text-brand-800 dark:text-viz-money" label="Available" value={s.availableCents / 100} format={DOLLARS} />
            <StatTile backdrop={<Eye />} backdropColor="text-viz-blue" label="Views" value={s.views} format={COMPACT} />
            <StatTile backdrop={<Megaphone />} label="Campaigns" value={s.campaignsJoined} />
            <StatTile backdrop={<Clapperboard />} label="Clips" value={s.clips} />
          </StatTiles>
        </MoneyHero>

        <section className="flex flex-col gap-3">
          <SectionTitle title="Your campaigns" href="/c/campaigns" linkLabel="See all" />
          <div className="flex flex-col gap-3">
            {PLACEHOLDER_JOINED.map((c) => (
              <JoinedCampaignRow key={c.id} campaign={c} clips={4} views={151_200} earnedCents={22_295} />
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <SectionTitle title="Campaigns for you" href="/c/campaigns" linkLabel="Discover" />
          <CardRail>
            {PLACEHOLDER_FOR_YOU.map((c) => (
              <CampaignCard key={c.id} campaign={c} />
            ))}
          </CardRail>
        </section>
      </div>
    </LoadingProvider>
  );
}
