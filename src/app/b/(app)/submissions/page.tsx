import type { Metadata } from "next";
import { PageHeader } from "@/components/app/page-header";
import { ReviewView } from "@/components/app/review-view";
import { SampleNotice } from "@/components/app/sample-notice";
import { REVIEW_DEADLINE_HOURS } from "@/lib/review";
import { reviewClips, sampleBrandCampaigns } from "@/lib/sample-brand";
import { SAMPLE_NOW } from "@/lib/sample-data";
import { simulateLoading } from "@/server/simulate-loading";

export const metadata: Metadata = { title: "Submissions — Clippifi" };

// Brand Submissions: the 72-hour decisions on every clip creators submitted (D4.5).
export default async function BrandReviewPage() {
  await simulateLoading();
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <PageHeader
          title="Submissions"
          info={`Decide each clip within ${REVIEW_DEADLINE_HOURS} hours of it starting to earn. Nothing is approved automatically.`}
        />
        <SampleNotice />
      </div>
      <ReviewView
        clips={reviewClips()}
        sampleNow={SAMPLE_NOW.toISOString()}
        hasLiveCampaign={sampleBrandCampaigns.some((c) => c.status === "live")}
      />
    </>
  );
}
