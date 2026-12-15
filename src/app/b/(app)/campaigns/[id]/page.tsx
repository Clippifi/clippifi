import type { Metadata } from "next";
import Link from "next/link";
import { BrandCampaignPage } from "@/components/app/brand-campaign-page";
import { LocalDraftCampaignPage } from "@/components/app/local-draft-campaign-page";
import { SampleNotice } from "@/components/app/sample-notice";
import { Button } from "@/components/ui/button";
import { brandCampaignPage } from "@/lib/sample-brand";
import { SAMPLE_NOW } from "@/lib/sample-data";
import { simulateLoading } from "@/server/simulate-loading";

export async function generateMetadata({ params }: PageProps<"/b/campaigns/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: `${brandCampaignPage(id)?.item.campaign.title ?? "Campaign"} — Clippifi` };
}

// D4.4: one campaign from the brand's side. SAMPLE data until the engine (E2).
export default async function CampaignPage({ params }: PageProps<"/b/campaigns/[id]">) {
  await simulateLoading();
  const { id } = await params;
  const data = brandCampaignPage(id);
  // A draft saved from the wizard on this device (SAMPLE until E2): shown from this browser.
  if (!data && id.startsWith("draft-")) {
    return (
      <>
        <LocalDraftCampaignPage draftId={decodeURIComponent(id.slice("draft-".length))} sampleNow={SAMPLE_NOW.toISOString()} />
        <SampleNotice />
      </>
    );
  }
  // Unknown, or another brand's: the same answer, so a campaign's existence never leaks.
  if (!data) {
    return (
      <div className="flex flex-col items-center gap-3 py-20 text-center">
        <h1 className="text-section font-semibold">Campaign not found</h1>
        <Button asChild variant="secondary">
          <Link href="/b/campaigns">Campaigns</Link>
        </Button>
      </div>
    );
  }
  return (
    <>
      <BrandCampaignPage data={data} sampleNow={SAMPLE_NOW.toISOString()} />
      <SampleNotice />
    </>
  );
}
