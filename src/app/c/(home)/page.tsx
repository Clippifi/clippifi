import type { Metadata } from "next";
import Link from "next/link";
import { JoinedCampaignCard } from "@/components/app/joined-campaign-row";
import { EmptyState } from "@/components/app/empty-state";
import { MoneyHero } from "@/components/app/money-hero";
import { SampleNotice } from "@/components/app/sample-notice";
import { SectionTitle } from "@/components/app/section-title";
import { COMPACT, DOLLARS, StatTile, StatTiles } from "@/components/app/stat-tile";
import { Clapperboard, Eye, Megaphone, Wallet } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { formatUSD, greetingFor, hourIn } from "@/lib/format";
import { LAUNCH_TIME_ZONE } from "@/lib/site";

import {
  sampleCampaigns,
  sampleClips,
  sampleCreatorSummary as summary,
} from "@/lib/sample-data";
import { requireSession } from "@/server/session";
import { simulateLoading } from "@/server/simulate-loading";

export const metadata: Metadata = { title: "Home — Clippifi" };

export default async function HomePage() {
  await simulateLoading();
  const { user } = await requireSession();
  const firstName = user.name?.split(" ")[0];
  const joinedAll = sampleCampaigns.filter((c) => c.joined);
  const joined = joinedAll.slice(0, 4);

  return (
    <>
      <div className="flex flex-col gap-2 pt-2">
        <h1 className="text-page font-semibold ">
          {greetingFor(hourIn(LAUNCH_TIME_ZONE))}
          {firstName ? `, ${firstName}` : ""}
        </h1>
        <SampleNotice />
      </div>

      <MoneyHero
        label="Lifetime earned"
        cents={summary.lifetimeCents}
        action={
          <Button variant="brand" asChild>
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
        <SectionTitle title="Your campaigns" href="/c/campaigns?joined=true" linkLabel="See all" />
        {joined.length === 0 ? (
          <div className="rounded-card bg-surface">
            <EmptyState
              icon={<Megaphone />}
              title="No campaigns yet"
              description="Campaigns you join show here, with what you've earned from each."
              action={
                <Button asChild>
                  <Link href="/c/campaigns">Find a campaign</Link>
                </Button>
              }
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {joined.map((c) => (
              <JoinedCampaignCard key={c.id} campaign={c} earnedCents={sampleClips.filter((clip) => clip.campaignId === c.id).reduce((s, clip) => s + clip.earnedCents, 0)} />
            ))}
          </div>
        )}
      </section>

    </>
  );
}
