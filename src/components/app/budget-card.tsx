"use client";

import Link from "next/link";
import { parseAsString, useQueryState } from "nuqs";
import { NextStep, STATUS } from "@/components/app/brand-campaign-row";
import { CampaignBanner } from "@/components/app/campaign-banner";
import { CampaignPicker } from "@/components/app/campaign-picker";
import { InfoLabel } from "@/components/app/info-tip";
import { LoadingButton, LoadingImage, LoadingText } from "@/components/app/loadable";
import { HomeCard } from "@/components/app/needs-attention";
import { Plus, Wallet } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useQueryHref } from "@/hooks/use-query-href";
import { formatUSD, formatUSDCompact } from "@/lib/format";
import type { BrandCampaign, LiveBudgets } from "@/lib/sample-brand";

/**
 * Brand Home → Budget (user, 2026-12-25): one campaign at a time, because money isn't shared between
 * campaigns and a total hides the one about to stop. It opens on the campaign that runs out soonest;
 * the picker (two or more) switches campaign or shows the total, kept in the address (?budget=).
 * With nothing running it shows the next step instead: a payment on its way, a draft, or a new campaign.
 */
export function BudgetCard({ budgets }: { budgets: LiveBudgets }) {
  const [picked, setPicked] = useQueryState("budget", parseAsString);
  const { campaigns, next } = budgets;

  if (campaigns.length === 0) {
    return (
      <HomeCard icon={<Wallet />} title="Budget">
        {next ? <NextUp item={next} /> : <NothingRunning />}
      </HomeCard>
    );
  }

  const several = campaigns.length > 1;
  const all = several && picked === "all";
  // An unknown or ended campaign in the address falls back to the one running out soonest.
  const one = campaigns.find((c) => c.id === picked) ?? campaigns[0];
  return (
    <HomeCard
      icon={<Wallet />}
      title="Budget"
      aside={
        several ? (
          <CampaignPicker
            look="quiet"
            campaigns={campaigns.map((c) => ({ id: c.id, title: c.title, aside: formatUSD(c.leftCents) }))}
            value={all ? "all" : one.id}
            onChange={setPicked}
          />
        ) : (
          <LoadingText className="min-w-0 truncate text-caption text-muted">{one.title}</LoadingText>
        )
      }
    >
      <Budget
        b={all ? budgets : one}
        paused={!all && one.paused}
        info={`${all ? "Live and paused campaigns, our" : "Our"} 10% fee included. Clips waiting for review are already taken off.`}
        // A total has no single campaign to top up: choose one on Campaigns.
        addHref={all ? "/b/campaigns" : `?fund=${encodeURIComponent(one.id)}`}
      />
    </HomeCard>
  );
}

/** Money left, how much is used, how long it lasts, and Add budget (money: yellow). */
function Budget({ b, paused, info, addHref }: { b: { budgetCents: number; leftCents: number; runwayDays: number | null }; paused: boolean; info: string; addHref: string }) {
  const withQuery = useQueryHref();
  const used = b.budgetCents > 0 ? (b.budgetCents - b.leftCents) / b.budgetCents : 0;
  const days = b.runwayDays;
  return (
    <div className="flex flex-1 flex-col justify-between gap-4">
      <div className="flex flex-col gap-1">
        <LoadingText className="text-small text-muted">
          <InfoLabel label="Left to spend">{info}</InfoLabel>
        </LoadingText>
        <div className="flex items-baseline justify-between gap-3">
          <LoadingText className="text-page leading-none font-semibold tabular-nums">{formatUSD(b.leftCents)}</LoadingText>
          <LoadingText className="text-small text-muted tabular-nums">
            <span className="font-medium text-foreground">{formatUSDCompact(b.budgetCents - b.leftCents)}</span> / {formatUSDCompact(b.budgetCents)}
          </LoadingText>
        </div>
      </div>
      <LoadingImage className="rounded-full">
        <div className="h-2 overflow-hidden rounded-full bg-default" role="img" aria-label={`${Math.round(used * 100)}% used`}>
          <div className="h-full rounded-full bg-brand" style={{ width: `${Math.max(2, used * 100)}%` }} />
        </div>
      </LoadingImage>
      <div className="flex items-center justify-between gap-3">
        {paused ? (
          <Badge variant={STATUS.paused.variant}>{STATUS.paused.label}</Badge>
        ) : b.leftCents === 0 ? (
          <Badge variant="warning">Out of budget</Badge>
        ) : (
          <LoadingText className="text-small text-muted">
            <InfoLabel label={days === null ? "No spending this week" : days < 1 ? "Lasts less than a day" : `Lasts about ${days} day${days === 1 ? "" : "s"}`}>At this week&apos;s pace.</InfoLabel>
          </LoadingText>
        )}
        <LoadingButton>
          <Button variant="brand" size="sm" asChild>
            <Link href={withQuery(addHref)}>
              <Plus />
              Add budget
            </Link>
          </Button>
        </LoadingButton>
      </div>
    </div>
  );
}

/** Nothing running, but a campaign is one step away: which one, its state, and that step. */
function NextUp({ item }: { item: BrandCampaign }) {
  const { campaign, status } = item;
  return (
    <div className="flex flex-1 flex-col justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3">
        <CampaignBanner banner={campaign.banner} className="w-24 shrink-0 rounded-thumb" />
        <div className="flex min-w-0 flex-col items-start gap-1.5">
          <p className="line-clamp-2 text-small font-medium">{campaign.title}</p>
          <Badge variant={STATUS[status].variant}>{STATUS[status].label}</Badge>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3">
        <p className="text-subhead font-semibold tabular-nums">{formatUSD(campaign.budgetCents)}</p>
        <NextStep status={status} toReview={0} href={`/b/campaigns/${campaign.id}`} campaignId={campaign.id} />
      </div>
    </div>
  );
}

function NothingRunning() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 py-4 text-center">
      <Wallet className="size-6 text-muted" />
      <p className="text-small font-medium">No campaign running</p>
      <Button variant="secondary" size="sm" asChild>
        <Link href="/b/campaigns/new">New campaign</Link>
      </Button>
    </div>
  );
}
