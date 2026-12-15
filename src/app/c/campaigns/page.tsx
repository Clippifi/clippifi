import type { Metadata } from "next";
import { DiscoverView } from "@/components/app/discover-view";
import { PageHeader } from "@/components/app/page-header";
import { SampleNotice } from "@/components/app/sample-notice";
import { SAMPLE_NOW, sampleCampaigns } from "@/lib/sample-data";
import { simulateLoading } from "@/server/simulate-loading";

export const metadata: Metadata = { title: "Discover — Clippifi" };

export default async function DiscoverPage() {
  await simulateLoading();
  return (
    <>
      <div className="flex flex-col gap-2">
        <PageHeader title="Discover" />
        <SampleNotice />
      </div>
      <DiscoverView campaigns={sampleCampaigns} now={SAMPLE_NOW} />
    </>
  );
}
