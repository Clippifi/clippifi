import type { Metadata } from "next";
import Link from "next/link";
import { BrandCampaignsView } from "@/components/app/brand-campaigns-view";
import { PageHeader } from "@/components/app/page-header";
import { SampleNotice } from "@/components/app/sample-notice";
import { Plus } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { sampleBrand, sampleBrandCampaigns, samplePendingReviews } from "@/lib/sample-brand";

export const metadata: Metadata = { title: "Campaigns — Clippifi" };

export default function BrandCampaignsPage() {
  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1.5">
          <PageHeader title="Campaigns" description="Every campaign you've created, its budget and what to do next." />
          <SampleNotice />
        </div>
        <Button variant="brand" asChild className="w-full sm:w-auto">
          <Link href="/b/campaigns/new">
            <Plus />
            New campaign
          </Link>
        </Button>
      </div>
      <BrandCampaignsView campaigns={sampleBrandCampaigns} pending={samplePendingReviews} brand={{ name: sampleBrand.name, verified: sampleBrand.verified, hue: sampleBrand.hue }} />
    </>
  );
}
