"use client";

import { useState } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BudgetMeter } from "@/components/app/budget-meter";
import { Slider } from "@/components/ui/slider";
import { budgetLeftCents, campaignRates, creatorRateFor, takeHomeEarnings, viewsToCap } from "@/lib/campaign-math";
import { formatCompact, formatUSD, formatUSDCompact } from "@/lib/format";
import type { Campaign, Platform } from "@/lib/sample-data";

const PLATFORM_NAME = { tiktok: "TikTok", instagram: "Instagram", youtube: "YouTube" } as const;

// The payout calculator (per platform), the budget and the main action.
export function CampaignEarnPanel({ campaign, action }: { campaign: Campaign; action: React.ReactNode }) {
  const rates = campaignRates(campaign);
  const [platform, setPlatform] = useState<Platform>(rates[0].platform);
  // Shown to the creator: take-home terms. Calculated from: the brand's own terms, with the fee
  // taken off the total (takeHomeEarnings), so the estimate is exact to the cent.
  const rate = creatorRateFor(campaign, platform) ?? rates[0].rate;
  const grossRate = campaign.rates[platform] ?? campaign.rates[rates[0].platform]!;

  const cap = viewsToCap(grossRate);
  const maxViews = Math.max(10_000, Math.ceil((cap * 1.2) / 1000) * 1000);
  const [wanted, setWanted] = useState(50_000);
  const views = Math.min(wanted, maxViews);
  const earned = takeHomeEarnings(views, grossRate);

  return (
    <section className="flex flex-col gap-5 rounded-card bg-surface p-4">
      <div>
        <p className="text-small font-medium text-muted">You earn on {PLATFORM_NAME[platform]}</p>
        <p className="text-stat leading-8 sm:text-hero sm:leading-9 font-semibold tabular-nums">
          {formatUSD(rate.rateCents)}
          <span className="text-subhead font-medium text-muted"> per 1,000 views</span>
        </p>
      </div>

      <div className="flex flex-col gap-3 rounded-inner bg-surface-secondary p-4">
        {rates.length > 1 && (
          <Tabs value={platform} onValueChange={(v) => setPlatform(v as Platform)}>
            <TabsList variant="segmented" aria-label="Platform" className="w-full bg-surface/70 dark:bg-background/40">
              {rates.map(({ platform: p }) => (
                <TabsTrigger key={p} value={p} className="flex-1">
                  {PLATFORM_NAME[p]}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        )}
        {/* Nothing around the slider may change height while it's dragged: on phones the browser
            re-anchors the scroll, the slider moves under the finger and the value jitters. So this
            row never wraps. No hint: moving the slider shows how it works. */}
        <div className="flex items-baseline justify-between gap-2 whitespace-nowrap">
          <span className="min-w-0 truncate text-small text-muted">
            <span className="font-semibold text-foreground tabular-nums">{formatCompact(views)}</span> views
          </span>
          <span className="shrink-0 text-subhead font-semibold text-success-soft-foreground tabular-nums">{formatUSD(earned)}</span>
        </div>
        <Slider tone="brand" value={[views]} min={0} max={maxViews} step={500} onValueChange={([v]) => setWanted(v)} aria-label="Views on one clip" />
      </div>

      <BudgetMeter
        spentCents={campaign.spentCents}
        budgetCents={campaign.budgetCents}
        aside={<span className="text-small text-muted tabular-nums">{formatUSDCompact(budgetLeftCents(campaign))} left</span>}
      />

      {action}
    </section>
  );
}
