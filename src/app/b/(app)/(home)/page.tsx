import { BrandDashboard } from "@/components/app/brand-dashboard";
import { budgetLeftShare } from "@/lib/campaign-math";
import { greetingFor, hourIn } from "@/lib/format";
import { LAUNCH_TIME_ZONE, SUPPORT_EMAIL } from "@/lib/site";
import {
  brandPerformance,
  liveBudgets,
  previousPerformance,
  reviewDeadlines,
  sampleBrand,
  sampleBrandCampaigns,
  samplePendingReviews,
} from "@/lib/sample-brand";
import { simulateLoading } from "@/server/simulate-loading";

// Brand Home: is the spend working, and what needs the brand? Performance, needs attention, budget,
// top clips and clippers, insights. The counts link to where each is handled; charts live in Analytics.

export default async function BrandHomePage() {
  await simulateLoading();
  const live = sampleBrandCampaigns.filter((c) => c.status === "live");
  const lowBudget = live.filter((c) => budgetLeftShare(c.campaign) < 0.2);
  // Nothing is approved automatically: once a clip starts earning the brand has 72 hours, then it's overdue.
  const { overdue } = reviewDeadlines();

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
        attention={{
          toReview: samplePendingReviews.length,
          overdue,
          lowBudgets: lowBudget.length,
          lowBudgetHref: lowBudget.length === 1 ? `?fund=${lowBudget[0].campaign.id}` : "/b/campaigns",
          paymentsDue: sampleBrandCampaigns.filter((c) => c.status === "awaiting_payment").length,
        }}
        budgets={liveBudgets()}
      />

      {/* No support inbox in v1 (appeals go to Clippifi): one clear way to reach us. */}
      <p className="text-caption text-muted">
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
