import type { Metadata } from "next";
import Link from "next/link";
import { JoinedCampaignCard } from "@/components/app/joined-campaign-row";
import { EmptyState } from "@/components/app/empty-state";
import { MoneyHero } from "@/components/app/money-hero";
import { NeedsAttention } from "@/components/app/needs-attention";
import { SectionTitle } from "@/components/app/section-title";
import { COMPACT, DOLLARS, StatTile, StatTiles } from "@/components/app/stat-tile";
import { Clapperboard, Eye, Megaphone, Wallet } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { greetingFor, hourIn } from "@/lib/format";
import { LAUNCH_TIME_ZONE } from "@/lib/site";

import {
  sampleCampaigns,
  sampleClips,
  sampleCreatorSummary as summary,
  sampleWithdrawals,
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
  const clipsWith = (status: string) => sampleClips.filter((c) => c.status === status).length;
  const needs = [
    { label: "Clips not found", n: clipsWith("clip_not_found"), href: "/c/submissions?show=action", info: "We can't see them on TikTok, so their views stopped counting. Make them public again." },
    { label: "Reconnect TikTok", n: clipsWith("reconnect_tiktok"), href: "/c/connections", info: "Payouts for these clips wait until you reconnect." },
    { label: "Failed withdrawals", n: sampleWithdrawals.filter((w) => w.status === "failed").length, href: "/c/earnings", info: "The money is back in your balance. Try again." },
  ];

  return (
    <>
      <div className="flex flex-col gap-2 pt-2">
        <h1 className="text-page font-semibold ">
          {greetingFor(hourIn(LAUNCH_TIME_ZONE))}
          {firstName ? `, ${firstName}` : ""}
        </h1>
      </div>

      <MoneyHero
        label="Lifetime earned"
        cents={summary.lifetimeCents}
        action={
          <Button variant="brand" asChild>
            <Link href="/c/earnings">
              <Wallet />
              Withdraw
            </Link>
          </Button>
        }
      >
        {/* Analytics' four colours: money yellow, views blue, clips grey, and green for the fourth. */}
        <StatTiles>
          <StatTile backdrop={<Wallet />} backdropColor="text-brand-800 dark:text-viz-money" label="Available" value={summary.availableCents / 100} format={DOLLARS} />
          <StatTile backdrop={<Eye />} backdropColor="text-viz-blue" label="Views" value={summary.views} format={COMPACT} />
          <StatTile backdrop={<Megaphone />} backdropColor="text-success" label="Campaigns" value={summary.campaignsJoined} />
          <StatTile backdrop={<Clapperboard />} label="Clips" value={summary.clips} />
        </StatTiles>
      </MoneyHero>

      {/* Money can stop without anyone noticing: say so here, only while something does need them. */}
      {needs.some((n) => n.n > 0) && <NeedsAttention needs={needs} />}

      <section className="flex flex-col gap-3">
        <SectionTitle title="Your campaigns" href="/c/campaigns?joined=true" linkLabel="See all" />
        {joined.length === 0 ? (
          <div className="rounded-card bg-surface">
            <EmptyState
              icon={<Megaphone />}
              title="No campaigns yet"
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
