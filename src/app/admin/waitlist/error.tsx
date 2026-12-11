"use client";

import { EmptyState } from "@/components/app/empty-state";
import { Warning } from "@/components/icons";
import { Button } from "@/components/ui/button";

// The list couldn't load: say so and offer to try again.
export default function WaitlistError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mt-2 rounded-card bg-surface">
      <EmptyState
        icon={<Warning />}
        title="The waitlist didn't load."
        description="Check your connection and try again."
        action={<Button variant="secondary" onClick={reset}>Retry</Button>}
      />
    </div>
  );
}
