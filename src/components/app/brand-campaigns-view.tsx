"use client";

import { cn } from "@/lib/utils";
import { FILTER_GAP } from "@/components/app/page-header";
import { PinnedToolbar } from "@/components/app/header-action";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BrandCampaignRow, type LocalDraftLinks } from "@/components/app/brand-campaign-row";
import { fundQuery } from "@/hooks/use-query-href";
import { EmptyState } from "@/components/app/empty-state";
import { Megaphone, Plus } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { draftErrors, isEmptyDraft, parseDrafts, previewCampaign, readDraftsRaw } from "@/lib/campaign-draft";
import type { BrandCampaign, BrandCampaignStatus, PendingReview } from "@/lib/sample-brand";
import type { Campaign } from "@/lib/sample-data";
import { LoadingButton } from "@/components/app/loadable";

const noSubscribe = () => () => {};

function localDrafts(raw: string | null, brand: Campaign["brand"]): { item: BrandCampaign; links: LocalDraftLinks }[] {
  return Object.entries(parseDrafts(raw))
    // Edits of existing campaigns aren't new drafts: they belong to their campaign's page.
    .filter(([, s]) => !isEmptyDraft(s.draft) && !s.draft.editOf)
    .sort((a, b) => b[1].updatedAt.localeCompare(a[1].updatedAt))
    .map(([id, s]) => {
      const ready = Object.keys(draftErrors(s.draft, "review", s.updatedAt.slice(0, 10))).length === 0;
      const campaign = { ...previewCampaign(s.draft, brand, new Date(s.updatedAt)), id: `draft-${id}`, title: s.draft.name.trim() || "Untitled campaign" };
      return {
        item: { campaign, status: "draft" as const, clips: 0, views: 0 },
        links: {
          edit: `/b/campaigns/new?draft=${encodeURIComponent(id)}`,
          fund: ready ? fundQuery("new", id) : null,
        },
      };
    });
}

const FILTER_VALUES = ["all", "live", "draft", "pending", "ended"] as const;
type Filter = (typeof FILTER_VALUES)[number];
const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "live", label: "Live" },
  { value: "draft", label: "Draft" },
  { value: "pending", label: "Pending" },
  { value: "ended", label: "Ended" },
];

// The brand's campaigns, filtered by status (reference 50.png). Paused campaigns count under Live
// (still running for clips already approved); Pending is waiting for its payment to land.
const GROUP: Record<BrandCampaignStatus, Exclude<Filter, "all">> = {
  draft: "draft",
  awaiting_payment: "pending",
  live: "live",
  paused: "live",
  ended: "ended",
};
export function BrandCampaignsView({ campaigns: server, pending, brand }: { campaigns: BrandCampaign[]; pending: PendingReview[]; brand: Campaign["brand"] }) {
  const [filter, setFilter] = useQueryState("show", parseAsStringLiteral(FILTER_VALUES).withDefault("all"));
  // SAMPLE: drafts saved from the wizard on this device, newest first, until the engine stores them (E2).
  const raw = useSyncExternalStore(noSubscribe, readDraftsRaw, () => null);
  const local = useMemo(() => localDrafts(raw, brand), [raw, brand]);
  const campaigns = [...local.map((l) => l.item), ...server];
  const links = new Map(local.map((l) => [l.item.campaign.id, l.links]));
  const matches = (c: BrandCampaign, f: Filter) => f === "all" || GROUP[c.status] === f;
  const shown = campaigns.filter((c) => matches(c, filter));

  return (
    <div className={cn("flex flex-col", FILTER_GAP)}>
      {/* Pinned under the top bar so they're in reach down a long list. Phones: the filters
          scroll sideways instead of running off the edge. */}
      <PinnedToolbar>
      <div className="no-scrollbar -mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        <LoadingButton>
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
        </LoadingButton>
      </div>
      </PinnedToolbar>

      {shown.length === 0 ? (
        <div className="rounded-card bg-surface">
          <EmptyState
            icon={<Megaphone />}
            title={filter === "draft" ? "No drafts" : filter === "pending" ? "Nothing waiting for payment" : "No campaigns here yet"}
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
            <BrandCampaignRow key={item.campaign.id} item={item} local={links.get(item.campaign.id)} toReview={pending.filter((r) => r.campaignId === item.campaign.id).length} />
          ))}
        </div>
      )}
    </div>
  );
}
