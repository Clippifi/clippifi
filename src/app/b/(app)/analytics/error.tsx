"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { EmptyState } from "@/components/app/empty-state";
import { Warning } from "@/components/icons";
import { Button } from "@/components/ui/button";

// Analytics couldn't load: keep the title so the page doesn't jump, say so, and offer to try again.
// Retry refetches the server data (router.refresh) before resetting, or it would show the same error.
export default function AnalyticsError({ reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const retry = () =>
    startTransition(() => {
      router.refresh();
      reset();
    });
  return (
    <div className="flex flex-col gap-6">
      <h1 className="pt-2 text-page font-semibold">Analytics</h1>
      <div className="rounded-card bg-surface">
        <EmptyState
          icon={<Warning />}
          title="Your results didn't load"
          description="Check your connection and try again."
          action={
            <Button variant="secondary" onClick={retry} disabled={pending}>
              {pending ? "Retrying…" : "Retry"}
            </Button>
          }
        />
      </div>
    </div>
  );
}
