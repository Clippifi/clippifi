import type { Metadata } from "next";
import Link from "next/link";
import { HeaderAction } from "@/components/app/header-action";
import { ClipsView } from "@/components/app/clips-view";
import { PageHeader } from "@/components/app/page-header";
import { SampleNotice } from "@/components/app/sample-notice";
import { Upload } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { SAMPLE_NOW, sampleClips, sampleRounds } from "@/lib/sample-data";
import { simulateLoading } from "@/server/simulate-loading";

export const metadata: Metadata = { title: "Submissions — Clippifi" };

export default async function ClipsPage() {
  await simulateLoading();
  return (
    <>
      <div className="flex flex-col gap-2">
        <PageHeader title="Submissions" />
        <SampleNotice />
      </div>
      <HeaderAction>
        <Button variant="brand" asChild>
          <Link href="/c/submit">
            <Upload />
            Submit a clip
          </Link>
        </Button>
      </HeaderAction>
      <ClipsView clips={sampleClips} rounds={sampleRounds} now={SAMPLE_NOW} />
    </>
  );
}
