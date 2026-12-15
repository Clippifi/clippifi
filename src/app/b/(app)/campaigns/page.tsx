import type { Metadata } from "next";
import Link from "next/link";
import { HeaderAction } from "@/components/app/header-action";
import { BrandCampaignsView } from "@/components/app/brand-campaigns-view";
import { PageHeader } from "@/components/app/page-header";
import { SampleNotice } from "@/components/app/sample-notice";
import { Plus } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { sampleBrand, sampleBrandCampaigns, samplePendingReviews } from "@/lib/sample-brand";
import { simulateLoading } from "@/server/simulate-loading";

export const metadata: Metadata = { title: "Campaigns — Clippifi" };

export default async function BrandCampaignsPage() {
  await simulateLoading();
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <PageHeader title="Campaigns" />
        <SampleNotice />
      </div>
      <HeaderAction>
        <Button variant="brand" asChild>
          <Link href="/b/campaigns/new">
            <Plus />
            New campaign
          </Link>
        </Button>
      </HeaderAction>
      <BrandCampaignsView campaigns={sampleBrandCampaigns} pending={samplePendingReviews} brand={{ name: sampleBrand.name, verified: sampleBrand.verified, hue: sampleBrand.hue }} />
    </>
  );
}
