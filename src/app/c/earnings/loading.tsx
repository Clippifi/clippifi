import { EarningsView } from "@/components/app/earnings-view";
import { LoadingProvider } from "@/components/app/loadable";
import { PageHeader } from "@/components/app/page-header";
import { SampleNotice } from "@/components/app/sample-notice";
import { PLACEHOLDER_EARNINGS } from "@/lib/placeholders";

// Earnings while it loads: the real page in loading mode (DESIGN.md → Loading).
export default function Loading() {
  return (
    <LoadingProvider>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <PageHeader title="Earnings" />
          <SampleNotice />
        </div>
        <EarningsView {...PLACEHOLDER_EARNINGS} />
      </div>
    </LoadingProvider>
  );
}
