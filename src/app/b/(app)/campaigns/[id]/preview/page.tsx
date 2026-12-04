import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CampaignDetail } from "@/components/app/campaign-detail";
import { brandCampaignPage } from "@/lib/sample-brand";
import { getSampleProof, SAMPLE_NOW } from "@/lib/sample-data";

export async function generateMetadata({ params }: PageProps<"/b/campaigns/[id]/preview">): Promise<Metadata> {
  const { id } = await params;
  return { title: `${brandCampaignPage(id)?.item.campaign.title ?? "Campaign"} (creator view) — Clippifi` };
}

// "View as creator": the brand's campaign exactly as creators see it before joining (the same
// page creators get), with joining switched off. SAMPLE data until the engine (E2).
export default async function CampaignPreviewPage({ params }: PageProps<"/b/campaigns/[id]/preview">) {
  const { id } = await params;
  const data = brandCampaignPage(id);
  if (!data) redirect(`/b/campaigns/${encodeURIComponent(id)}`);
  const campaign = { ...data.item.campaign, joined: false };
  return (
    <CampaignDetail
      campaign={campaign}
      proof={getSampleProof(campaign)}
      tiktokConnected
      now={SAMPLE_NOW}
      previewBackHref={`/b/campaigns/${encodeURIComponent(id)}`}
    />
  );
}
