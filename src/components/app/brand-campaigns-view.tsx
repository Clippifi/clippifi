"use client";

import { parseAsStringLiteral, useQueryState } from "nuqs";
import Link from "next/link";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BrandCampaignRow } from "@/components/app/brand-campaign-row";
import { EmptyState } from "@/components/app/empty-state";
import { Megaphone, Plus } from "@/components/icons";
import { Button } from "@/components/ui/button";
import type { BrandCampaign, BrandCampaignStatus, PendingReview } from "@/lib/sample-brand";

const FILTER_VALUES = ["all", "live", "setup", "ended"] as const;
type Filter = (typeof FILTER_VALUES)[number];
const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "live", label: "Live" },
  { value: "setup", label: "To launch" },
  { value: "ended", label: "Ended" },
];

// The brand's campaigns, filtered by status. Paused campaigns count under Live (they're still
// running for clips already approved); drafts and campaigns waiting for their transfer are "To launch".
const GROUP: Record<BrandCampaignStatus, Exclude<Filter, "all">> = {
  draft: "setup",
  awaiting_payment: "setup",
  live: "live",
  paused: "live",
  ended: "ended",
};
export function BrandCampaignsView({ campaigns, pending }: { campaigns: BrandCampaign[]; pending: PendingReview[] }) {
  const [filter, setFilter] = useQueryState("show", parseAsStringLiteral(FILTER_VALUES).withDefault("all"));
  const matches = (c: BrandCampaign, f: Filter) => f === "all" || GROUP[c.status] === f;
  const shown = campaigns.filter((c) => matches(c, filter));

  return (
    <div className="flex flex-col gap-4">
      {/* Phones: the filters scroll sideways instead of running off the edge. */}
      <div className="no-scrollbar -mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
          <TabsList variant="segmented" aria-label="Filter campaigns">
            {FILTERS.map((f) => (
              <TabsTrigger key={f.value} value={f.value}>
                {f.label}
                <span data-count>{campaigns.filter((c) => matches(c, f.value)).length}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {shown.length === 0 ? (
        <div className="rounded-card bg-card">
          <EmptyState
            icon={<Megaphone />}
            title={filter === "setup" ? "Nothing waiting to launch" : "No campaigns here yet"}
            description="Create a campaign, fund it, and creators can start posting for you."
            action={
              <Button variant="brand" asChild>
                <Link href="/b/campaigns/new">
                  <Plus />
                  New campaign
                </Link>
              </Button>
            }
          />
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {shown.map((item) => (
            <BrandCampaignRow key={item.campaign.id} item={item} toReview={pending.filter((r) => r.campaignId === item.campaign.id).length} />
          ))}
        </div>
      )}
    </div>
  );
}
