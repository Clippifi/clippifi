import { BrandCampaignsView } from "@/components/app/brand-campaigns-view";
import { LoadingProvider } from "@/components/app/loadable";
import { PageHeader } from "@/components/app/page-header";
import { SampleNotice } from "@/components/app/sample-notice";
import { PLACEHOLDER_BRAND_CAMPAIGNS } from "@/lib/placeholders";

// Brand Campaigns while it loads: the real header and list in loading mode (a typical four rows).
export default function Loading() {
  return (
    <LoadingProvider>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          <PageHeader title="Campaigns" />
          <SampleNotice />
        </div>
        <BrandCampaignsView campaigns={PLACEHOLDER_BRAND_CAMPAIGNS} pending={[]} brand={PLACEHOLDER_BRAND_CAMPAIGNS[0].campaign.brand} />
      </div>
    </LoadingProvider>
  );
}
