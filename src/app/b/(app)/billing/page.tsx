import { dayKey } from "@/lib/date-range";
import type { Metadata } from "next";
import { BillingView } from "@/components/app/billing-view";
import { PageHeader } from "@/components/app/page-header";
import { SAMPLE_NOW } from "@/lib/sample-data";
import { simulateLoading } from "@/server/simulate-loading";

export const metadata: Metadata = { title: "Billing — Clippifi" };

// D4.6: money that has left a campaign (credit, pending refunds, withdrawals). SAMPLE until E1/E2.
export default async function BrandBillingPage() {
  await simulateLoading();
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <PageHeader title="Billing" info="When you end a campaign, its unspent budget comes here after review, within 5 business days. Use it for another, or withdraw it to the account you paid from, also 5 business days." />
      </div>
      <BillingView today={dayKey(SAMPLE_NOW)} />
    </>
  );
}
