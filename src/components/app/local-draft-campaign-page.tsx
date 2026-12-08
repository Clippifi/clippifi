"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { BrandCampaignPage } from "@/components/app/brand-campaign-page";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { fundQuery } from "@/hooks/use-query-href";
import { draftErrors, parseDrafts, previewCampaign, readDraftsRaw } from "@/lib/campaign-draft";
import type { BrandCampaignPageData } from "@/lib/sample-brand";
import { sampleBrand } from "@/lib/sample-brand";

const noSubscribe = () => () => {};

// A draft saved from the wizard on this device, shown on the same campaign page as every other
// campaign (Details, Edit, Fund), instead of dropping the brand straight into the wizard.
// SAMPLE until the engine stores drafts (E2).
export function LocalDraftCampaignPage({ draftId, sampleNow }: { draftId: string; sampleNow: string }) {
  // undefined while rendering on the server: the drafts live in this browser.
  const raw = useSyncExternalStore(noSubscribe, readDraftsRaw, () => undefined);
  if (raw === undefined) return <Skeleton className="h-64 w-full rounded-card" />;

  const saved = parseDrafts(raw)[draftId];
  if (!saved || saved.draft.editOf) {
    return (
      <div className="flex flex-col items-center gap-3 py-20 text-center">
        <h1 className="text-section font-semibold">Campaign not found</h1>
        <Button asChild variant="secondary">
          <Link href="/b/campaigns">Campaigns</Link>
        </Button>
      </div>
    );
  }

  const brand = { name: sampleBrand.name, verified: sampleBrand.verified, hue: sampleBrand.hue };
  const campaign = {
    ...previewCampaign(saved.draft, brand, new Date(saved.updatedAt)),
    id: `draft-${draftId}`,
    title: saved.draft.name.trim() || "Untitled campaign",
  };
  const ready = Object.keys(draftErrors(saved.draft, "review", saved.updatedAt.slice(0, 10))).length === 0;
  const data: BrandCampaignPageData = {
    item: { campaign, status: "draft", clips: 0, views: 0 },
    clips: [],
    waitingCount: 0,
    pastMinimumCount: 0,
    underMinimumCount: 0,
    creators: [],
    creatorCount: 0,
    money: { budgetCents: 0, paidOutCents: 0, owedCents: 0, waitingCents: 0, leftCents: 0 },
    pastMinimumIds: [],
    tags: saved.draft.tags,
    materials: saved.draft.referenceLinks.filter((l) => l.url.trim()),
  };
  return (
    <BrandCampaignPage
      data={data}
      sampleNow={sampleNow}
      links={{ edit: `/b/campaigns/new?draft=${encodeURIComponent(draftId)}`, fund: ready ? fundQuery("new", draftId) : null }}
    />
  );
}
