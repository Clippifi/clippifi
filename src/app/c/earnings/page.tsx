import type { Metadata } from "next";
import { EarningsView } from "@/components/app/earnings-view";
import { PageHeader } from "@/components/app/page-header";
import { SampleNotice } from "@/components/app/sample-notice";
import {
  SAMPLE_NGN_PER_USD,
  SAMPLE_NOW,
  SAMPLE_TRANSFER_FEE_NGN,
  SAMPLE_IDENTITY_VERIFIED,
  SAMPLE_VERIFIED_NAME,
  SAMPLE_WITHDRAWN_TODAY_CENTS,
  NIGERIAN_BANKS,
  sampleClips,
  sampleCreatorSummary,
  samplePayoutAccount,
  sampleRounds,
  sampleWithdrawals,
} from "@/lib/sample-data";
import { simulateLoading } from "@/server/simulate-loading";

export const metadata: Metadata = { title: "Earnings — Clippifi" };

export default async function EarningsPage({ searchParams }: PageProps<"/c/earnings">) {
  await simulateLoading();
  // ?tab=withdrawals opens straight onto withdrawals (for links from emails and notifications).
  const { tab, first } = await searchParams;
  // SAMPLE: ?first=1 shows a creator who has never withdrawn (no identity check, no bank yet).
  const firstTime = first === "1";
  return (
    <>
      <div className="flex flex-col gap-2">
        <PageHeader title="Earnings" />
        <SampleNotice />
      </div>
      <EarningsView
        summary={sampleCreatorSummary}
        clips={sampleClips}
        rounds={sampleRounds}
        withdrawals={sampleWithdrawals}
        account={firstTime ? null : samplePayoutAccount}
        withdrawnTodayCents={SAMPLE_WITHDRAWN_TODAY_CENTS}
        identityVerified={firstTime ? false : SAMPLE_IDENTITY_VERIFIED}
        verifiedName={SAMPLE_VERIFIED_NAME}
        banks={NIGERIAN_BANKS}
        first={firstTime}
        ngnPerUsd={SAMPLE_NGN_PER_USD}
        feeNaira={SAMPLE_TRANSFER_FEE_NGN}
        now={SAMPLE_NOW}
        initialTab={tab === "withdrawals" ? "withdrawals" : "unlocking"}
      />
    </>
  );
}
