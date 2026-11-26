import type { Metadata } from "next";
import { CampaignWizard } from "@/components/app/campaign-wizard";
import { dayIn } from "@/lib/format";
import { sampleBrand } from "@/lib/sample-brand";
import { LAUNCH_TIME_ZONE } from "@/lib/site";

export const metadata: Metadata = { title: "New campaign — Clippifi" };

export default function NewCampaignPage() {
  return (
    <div className="mx-auto w-full max-w-[1100px]">
      <CampaignWizard
        brand={{ name: sampleBrand.name, verified: sampleBrand.verified, hue: sampleBrand.hue }}
        today={dayIn(LAUNCH_TIME_ZONE)}
      />
    </div>
  );
}
