import {
  BrandDashboard,
  type CampaignLine,
  type NeedItem,
} from "@/components/app/brand-dashboard";
import { brandCostCents } from "@/lib/brand-math";
import { budgetLeftShare } from "@/lib/campaign-math";
import {
  formatCompact,
  formatUSD,
  formatUSDCompact,
  greetingFor,
  hourIn,
} from "@/lib/format";
import { LAUNCH_TIME_ZONE, SUPPORT_EMAIL } from "@/lib/site";
import {
  brandPerformance,
  liveBudgets,
  previousPerformance,
  reviewDeadlines,
  sampleBrand,
  sampleBrandCampaigns,
  samplePendingReviews,
  waitingForReview,
} from "@/lib/sample-brand";

// Brand Home, a dashboard: is the money working (campaign health cards beside the live budget), what
// needs the brand (reviews against their 72-hour deadline, transfers, drafts, low budgets), its best
// clips and its campaigns.
export default function BrandHomePage() {
  const live = sampleBrandCampaigns.filter((c) => c.status === "live");
  const lowBudget = live.filter((c) => budgetLeftShare(c.campaign) < 0.2);
  // Nothing is approved automatically: once a clip starts earning the brand has 72 hours, then it's overdue.
  const { overdue, nextDueHours } = reviewDeadlines();
  const toReview = (id: string) =>
    samplePendingReviews.filter((r) => r.campaignId === id).length;

  const needs: NeedItem[] = [
    ...(samplePendingReviews.length > 0
      ? [
          {
            id: "review",
            icon: "review" as const,
            title: `Review ${samplePendingReviews.length} clip${samplePendingReviews.length === 1 ? "" : "s"}`,
            detail:
              overdue > 0
                ? `${overdue} overdue. Nothing is approved automatically.`
                : nextDueHours !== null
                  ? `The next is due in ${nextDueHours}h.`
                  : "None due yet.",
            href: "/b/submissions",
          },
        ]
      : []),
    ...sampleBrandCampaigns
      .filter((c) => c.status === "awaiting_payment")
      .map((c) => ({
        id: `pay-${c.campaign.id}`,
        icon: "bank" as const,
        title: "Waiting for your bank transfer",
        detail: `${formatUSD(brandCostCents(c.campaign.budgetCents))} for ${c.campaign.title}`,
        href: "/b/billing",
      })),
    ...sampleBrandCampaigns
      .filter((c) => c.status === "draft")
      .map((c) => ({
        id: `fund-${c.campaign.id}`,
        icon: "draft" as const,
        title: "Fund your draft",
        detail: `${c.campaign.title} · ${formatUSDCompact(c.campaign.budgetCents)}`,
        href: `/b/campaigns/${c.campaign.id}/fund`,
      })),
    ...lowBudget.map((c) => ({
      id: `low-${c.campaign.id}`,
      icon: "budget" as const,
      title: "Budget running low",
      detail: `${c.campaign.title} · under 20% left`,
      href: `/b/campaigns/${c.campaign.id}/fund`,
    })),
  ];

  const campaigns: CampaignLine[] = sampleBrandCampaigns.map(
    ({ campaign: c, status, views }) => ({
      id: c.id,
      title: c.title,
      banner: c.banner,
      status,
      href: `/b/campaigns/${c.id}`,
      detail:
        status === "draft"
          ? `${formatUSDCompact(c.budgetCents)} planned`
          : status === "awaiting_payment"
            ? `${formatUSDCompact(c.budgetCents)} budget`
            : toReview(c.id) > 0
              ? `${toReview(c.id)} to review · ${formatCompact(views)} views`
              : status === "ended"
                ? `${formatCompact(views)} views · ${formatUSDCompact(c.spentCents)} spent`
                : `${formatCompact(views)} views · ${formatUSDCompact(c.spentCents)} of ${formatUSDCompact(c.budgetCents)}`,
    }),
  );

  return (
    <>
      <BrandDashboard
        greeting={`${greetingFor(hourIn(LAUNCH_TIME_ZONE))}, ${sampleBrand.name}`}
        ranges={{
          "7d": brandPerformance("7d"),
          "30d": brandPerformance("30d"),
          all: brandPerformance("all"),
        }}
        previous={{
          "7d": previousPerformance("7d"),
          "30d": previousPerformance("30d"),
          all: previousPerformance("all"),
        }}
        waiting={{ count: samplePendingReviews.length, ...waitingForReview() }}
        budgets={liveBudgets()}
        needs={needs}
        campaigns={campaigns}
      />

      {/* No support inbox in v1 (appeals go to Clippifi): one clear way to reach us. */}
      <p className="text-caption text-muted-foreground">
        Questions about a payment or a clip?{" "}
        <a
          href={`mailto:${SUPPORT_EMAIL}`}
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Contact Clippifi
        </a>
      </p>
    </>
  );
}
