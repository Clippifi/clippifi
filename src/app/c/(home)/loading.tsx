import { JoinedCampaignCard } from "@/components/app/joined-campaign-row";
import { SetupChecklist } from "@/components/app/setup-checklist";
import { LoadingProvider, LoadingText } from "@/components/app/loadable";
import { MoneyHero } from "@/components/app/money-hero";
import { SampleNotice } from "@/components/app/sample-notice";
import { SectionTitle } from "@/components/app/section-title";
import { COMPACT, DOLLARS, StatTile, StatTiles } from "@/components/app/stat-tile";
import { Clapperboard, Eye, Megaphone, Wallet } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { PLACEHOLDER_CREATOR_SUMMARY as s, PLACEHOLDER_JOINED } from "@/lib/placeholders";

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

        <SetupChecklist
          steps={[
            { label: "Create your account", helper: "You're signed in.", done: true },
            { label: "Connect your social accounts", helper: "Link the TikTok you post from.", done: false, action: { href: "/c/connections", label: "Connect TikTok" } },
            { label: "Join a campaign", helper: "Pick one on Discover.", done: true },
            { label: "Submit your first clip", helper: "Post on TikTok, then submit it within 30 minutes.", done: true },
          ]}
        />

        <MoneyHero
          label="Lifetime earned"
          cents={s.lifetimeCents}
          action={
            <Button variant="brand">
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
          <SectionTitle title="Your campaigns" href="/c/campaigns?joined=true" linkLabel="See all" />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {PLACEHOLDER_JOINED.map((c) => (
              <JoinedCampaignCard key={c.id} campaign={c} earnedCents={22_295} />
            ))}
          </div>
        </section>

      </div>
    </LoadingProvider>
  );
}
