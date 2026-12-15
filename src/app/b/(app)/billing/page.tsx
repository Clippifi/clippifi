import { dayKey } from "@/lib/date-range";
import type { Metadata } from "next";
import { BillingView } from "@/components/app/billing-view";
import { PageHeader } from "@/components/app/page-header";
import { SampleNotice } from "@/components/app/sample-notice";
import { SAMPLE_NOW } from "@/lib/sample-data";
import { simulateLoading } from "@/server/simulate-loading";

export const metadata: Metadata = { title: "Billing — Clippifi" };

// D4.6: money that has left a campaign (credit, pending refunds, withdrawals). SAMPLE until E1/E2.
export default async function BrandBillingPage() {
  await simulateLoading();
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <PageHeader title="Billing" info="Campaign budgets stay with their campaign. When you end one, its unspent budget comes here as credit after review: use it for another campaign, or withdraw it to the account you paid from." />
        <SampleNotice />
      </div>
      <BillingView today={dayKey(SAMPLE_NOW)} />
    </>
  );
}
