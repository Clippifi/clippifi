import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { FundCheckout, type FundCampaign, type FundStatus } from "@/components/app/fund-checkout";
import { sampleBrandCampaigns } from "@/lib/sample-brand";

export const metadata: Metadata = { title: "Fund campaign — Clippifi" };

// SAMPLE: ?demo=failed|pending|paid previews a result until a gateway is connected (D4.3).
const DEMOS: FundStatus[] = ["failed", "pending", "paid"];

export default async function FundPage({ params, searchParams }: PageProps<"/b/campaigns/[id]/fund">) {
  const { id } = await params;
  const { demo } = await searchParams;
  const preview = DEMOS.find((d) => d === demo);

  // A campaign straight from the wizard: its draft is in this tab (sessionStorage), read on the client.
  if (id === "new") return <FundCheckout campaign={null} mode="fund" demo={preview} />;

  const found = sampleBrandCampaigns.find((c) => c.campaign.id === id);
  if (!found) notFound();
  if (found.status === "ended") redirect("/b/campaigns");

  const c = found.campaign;
  const campaign: FundCampaign = {
    id: c.id,
    title: c.title,
    banner: c.banner,
    rateCents: c.rates.tiktok?.rateCents ?? 0,
    budgetCents: c.budgetCents,
  };
  const topUp = found.status === "live" || found.status === "paused";

  return (
    <FundCheckout
      campaign={campaign}
      mode={topUp ? "add" : "fund"}
      demo={found.status === "awaiting_payment" ? "pending" : preview}
    />
  );
}
