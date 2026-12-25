"use client";

import { usePathname, useRouter } from "next/navigation";
import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { FundCheckout, type FundCampaign, type FundStatus } from "@/components/app/fund-checkout";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { HOME_SAMPLES, homeSample, type HomeSample } from "@/lib/sample-brand";

// Fund as a centred popup with a blurred backdrop, on phones and desktop alike (design review
// 1C/7A: consistency first). It opens over whatever page you're on when the address has ?fund=:
// a campaign id (Fund a draft, Add budget to a live one), or "new" with ?draft= for a campaign
// straight from the wizard. In the address, so Back closes it and reload keeps it (State rule).
// SAMPLE: ?demo=failed|pending|paid previews a result until a gateway is connected (D4.3).

const DEMOS = ["failed", "pending", "paid"] as const;

function sampleFund(id: string, home: HomeSample | null): { campaign: FundCampaign; mode: "fund" | "add"; demo?: FundStatus } | null {
  const found = homeSample(home).campaigns.find((c) => c.campaign.id === id);
  if (!found || found.status === "ended") return null;
  const c = found.campaign;
  return {
    campaign: { id: c.id, title: c.title, banner: c.banner, rateCents: c.rates.tiktok?.rateCents ?? 0, budgetCents: c.budgetCents },
    mode: found.status === "live" || found.status === "paused" ? "add" : "fund",
    demo: found.status === "awaiting_payment" ? "pending" : undefined,
  };
}

export function FundDialog() {
  const router = useRouter();
  const pathname = usePathname();
  const [{ fund, draft, demo, sample: home }, set] = useQueryStates({
    fund: parseAsString,
    draft: parseAsString,
    demo: parseAsStringLiteral(DEMOS),
    sample: parseAsStringLiteral(HOME_SAMPLES),
  });
  if (!fund) return null;

  const fromWizard = fund === "new";
  const sample = fromWizard ? null : sampleFund(fund, home);
  // Close without paying: drop the popup from the address, keep everything else as it was.
  const close = () => void set({ fund: null, demo: null }, { history: "replace" });
  // After paying: a wizard draft is now a campaign, so leave the wizard for Campaigns.
  const done = () => {
    if (fromWizard && pathname.startsWith("/b/campaigns/new")) router.push("/b/campaigns");
    else close();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent
        overlayClassName="bg-black/25 supports-backdrop-filter:backdrop-blur-md"
        // Wide (two columns) only while choosing the amount; the receipt keeps the compact size.
        // Don't jump into the amount box on open: on phones that pops the keyboard over the popup.
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="flex max-h-[calc(100svh-2rem)] w-[calc(100%-2rem)] flex-col gap-0 overflow-y-auto overscroll-contain p-0 sm:max-w-[32rem] md:has-[[data-fund-wide]]:max-w-[52rem] md:has-[[data-fund-wide]]:bg-[linear-gradient(90deg,var(--color-muted)_50%,var(--color-popover)_50%)]"
      >
        {fromWizard || sample ? (
          <FundCheckout
            key={fund}
            campaign={sample?.campaign ?? null}
            mode={sample?.mode ?? "fund"}
            demo={demo ?? sample?.demo}
            draftId={fromWizard ? (draft ?? undefined) : undefined}
            onClose={close}
            onDone={done}
          />
        ) : (
          <FundCheckout campaign={null} mode="fund" draftId={undefined} onClose={close} onDone={close} />
        )}
      </DialogContent>
    </Dialog>
  );
}
