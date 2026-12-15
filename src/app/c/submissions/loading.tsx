import { ClipsView } from "@/components/app/clips-view";
import { LoadingProvider } from "@/components/app/loadable";
import { PageHeader } from "@/components/app/page-header";
import { SampleNotice } from "@/components/app/sample-notice";
import { PLACEHOLDER_CLIPS, PLACEHOLDER_NOW } from "@/lib/placeholders";

// Submissions while it loads: the real page in loading mode (DESIGN.md → Loading), two rows of clips.
export default function Loading() {
  return (
    <LoadingProvider>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <PageHeader title="Submissions" />
          <SampleNotice />
        </div>
        <ClipsView clips={PLACEHOLDER_CLIPS} rounds={[]} now={PLACEHOLDER_NOW} />
      </div>
    </LoadingProvider>
  );
}
