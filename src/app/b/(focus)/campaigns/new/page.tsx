import type { Metadata } from "next";
import { CampaignWizard } from "@/components/app/campaign-wizard";
import { dayIn } from "@/lib/format";
import { sampleBrand } from "@/lib/sample-brand";
import { LAUNCH_TIME_ZONE } from "@/lib/site";

export const metadata: Metadata = { title: "New campaign — Clippifi" };

// Full screen (the focus frame, like Fund): the wizard brings its own top and bottom bars.
export default function NewCampaignPage() {
  return (
    <CampaignWizard
      brand={{ name: sampleBrand.name, verified: sampleBrand.verified, hue: sampleBrand.hue }}
      today={dayIn(LAUNCH_TIME_ZONE)}
    />
  );
}
