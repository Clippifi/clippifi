import type { Metadata } from "next";
import Link from "next/link";
import { CampaignCard } from "@/components/app/campaign-card";
import { CardRail } from "@/components/app/card-rail";
import { IconTile } from "@/components/app/icon-tile";
import { TikTokIcon } from "@/components/app/platform-icons";
import { JoinedCampaignRow } from "@/components/app/joined-campaign-row";
import { MoneyHero } from "@/components/app/money-hero";
import { SampleNotice } from "@/components/app/sample-notice";
import { SectionTitle } from "@/components/app/section-title";
import { COMPACT, DOLLARS, StatTile, StatTiles } from "@/components/app/stat-tile";
import { Clapperboard, Eye, Megaphone, Wallet } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { formatUSD, greetingFor, hourIn } from "@/lib/format";
import { LAUNCH_TIME_ZONE } from "@/lib/site";

import {
  SAMPLE_NOW,
  sampleCampaigns,
  sampleClips,
  sampleCreatorSummary as summary,
} from "@/lib/sample-data";
import { requireSession } from "@/server/session";
import { getTikTokAccount } from "@/server/tiktok";
import { simulateLoading } from "@/server/simulate-loading";

export const metadata: Metadata = { title: "Home — Clippifi" };

export default async function HomePage() {
  await simulateLoading();
  const { user } = await requireSession();
  const tiktok = await getTikTokAccount(user.id);
  const firstName = user.name?.split(" ")[0];
  const joined = sampleCampaigns.filter((c) => c.joined).slice(0, 3);
  const forYou = sampleCampaigns.filter((c) => !c.joined && c.state === "active");

  return (
    <>
      <div className="flex flex-col gap-2 pt-2">
        <h1 className="text-page font-semibold ">
          {greetingFor(hourIn(LAUNCH_TIME_ZONE))}
          {firstName ? `, ${firstName}` : ""}
        </h1>
        <SampleNotice />
      </div>

      {!tiktok && (
        <section className="flex flex-col gap-4 rounded-card bg-surface p-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-4">
          <IconTile className="bg-[#161616] text-white">
            <TikTokIcon />
          </IconTile>
          <div className="min-w-0 flex-1">
            <h2 className="text-subhead leading-6 font-semibold ">Connect your TikTok to start earning</h2>
          </div>
          </div>
          <Button variant="brand" asChild className="w-full sm:w-auto">
            <Link href="/c/connections">
              Connect TikTok
            </Link>
          </Button>
        </section>
      )}

      <MoneyHero
        label="Lifetime earned"
        cents={summary.lifetimeCents}
        action={
          <Button variant="brand" asChild className="w-full sm:w-auto">
            <Link href="/c/earnings">
              <Wallet />
              Withdraw {formatUSD(summary.availableCents)}
            </Link>
          </Button>
        }
      >
        {/* Colours mean something: money yellow, views blue; plain counts stay grey. */}
        <StatTiles>
          <StatTile backdrop={<Wallet />} backdropColor="text-brand-800 dark:text-viz-money" label="Available" value={summary.availableCents / 100} format={DOLLARS} />
          <StatTile backdrop={<Eye />} backdropColor="text-viz-blue" label="Views" value={summary.views} format={COMPACT} />
          <StatTile backdrop={<Megaphone />} label="Campaigns" value={summary.campaignsJoined} />
          <StatTile backdrop={<Clapperboard />} label="Clips" value={summary.clips} />
        </StatTiles>
      </MoneyHero>

      <section className="flex flex-col gap-3">
        <SectionTitle title="Your campaigns" href="/c/campaigns" linkLabel="See all" />
        <div className="flex flex-col gap-3">
          {joined.map((c) => {
            const clips = sampleClips.filter((clip) => clip.campaignId === c.id);
            return (
              <JoinedCampaignRow
                key={c.id}
                campaign={c}
                clips={clips.length}
                views={clips.reduce((s, clip) => s + clip.views, 0)}
                earnedCents={clips.reduce((s, clip) => s + clip.earnedCents, 0)}
              />
            );
          })}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle title="Campaigns for you" href="/c/campaigns" linkLabel="Discover" />
        <CardRail>
          {forYou.map((c) => (
            <CampaignCard key={c.id} campaign={c} now={SAMPLE_NOW} />
          ))}
        </CardRail>
      </section>
    </>
  );
}
