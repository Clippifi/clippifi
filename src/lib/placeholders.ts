// Placeholder content for loading screens (each route's loading.tsx). The real components render it
// inside <LoadingProvider>, where the Loadable primitives paint every word as the Skeleton shimmer,
// so nobody reads it: it only gives each skeleton the size of what loads (realistic text lengths and
// typical list counts). Shapes come from the sample data until the engine serves real data.

import type { BrandPerformance, LiveBudgets, PreviousPerformance } from "@/lib/sample-brand";
import { sampleBrandCampaigns } from "@/lib/sample-brand";
import {
  NIGERIAN_BANKS,
  SAMPLE_IDENTITY_VERIFIED,
  SAMPLE_NGN_PER_USD,
  SAMPLE_NOW,
  SAMPLE_TRANSFER_FEE_NGN,
  SAMPLE_VERIFIED_NAME,
  SAMPLE_WITHDRAWN_TODAY_CENTS,
  sampleCampaigns,
  sampleClips,
  sampleCreatorSummary,
  samplePayoutAccount,
  sampleRounds,
  sampleWithdrawals,
} from "@/lib/sample-data";

const days = Array.from({ length: 30 }, (_, i) => ({ day: `2026-01-${String(i + 1).padStart(2, "0")}`, views: 0, spentCents: 0 }));

/** Brand Home's numbers for a range. */
export const PLACEHOLDER_PERF: BrandPerformance = {
  series: days,
  views: 1_100_000,
  spentCents: 161_590,
  costPer1kCents: 147,
  listPer1kCents: 165,
  saved: 0.1,
  freeViews: 120_700,
  topClips: [0, 1, 2, 3].map((i) => ({ id: `placeholder-${i}`, campaignId: "placeholder", creatorName: "Ada Okafor", title: "Nobody tells you the first hire is the hardest", coverHue: 270, views: 182_400, costPer1kCents: 60 })),
  overperformer: { id: "placeholder", title: "Clip the Founders Podcast, season 4", views: 1_100_000, freeViews: 120_700, spentCents: 161_590 },
  topClippers: ["Ada Okafor", "Amaka Obi", "Seyi Danjuma", "Musa Garba", "Efe Ighalo"].map((name, i) => ({ name, views: 180_000 - i * 15_000, clips: 2 })),
};

/** Brand Home's budget card. */
export const PLACEHOLDER_BUDGETS: LiveBudgets = { budgetCents: 400_000, paidOutCents: 108_265, owedCents: 53_325, waitingCents: 6_237, leftCents: 272_173, runwayDays: 24, next: null, campaigns: [{ id: "p", title: "Clip the Founders Podcast", paused: false, budgetCents: 400_000, spentCents: 161_590, waitingCents: 6_237, leftCents: 272_173, runwayDays: 24 }] };

export const PLACEHOLDER_PREVIOUS: PreviousPerformance = { views: 205_000, spentCents: 100_000, costPer1kCents: 150, freeViews: 100_000 };

/** The brand's campaign list (a typical account: four campaigns). */
export const PLACEHOLDER_BRAND_CAMPAIGNS = sampleBrandCampaigns.slice(0, 4);

/** A creator's joined campaigns on Home (two rows) and the "for you" rail (three cards). */
export const PLACEHOLDER_JOINED = sampleCampaigns.filter((c) => c.joined).slice(0, 2);
export const PLACEHOLDER_FOR_YOU = sampleCampaigns.filter((c) => !c.joined).slice(0, 3);

export const PLACEHOLDER_CREATOR_SUMMARY = sampleCreatorSummary;

/** A placeholder "now", so relative dates read like real ones. */
export const PLACEHOLDER_NOW = SAMPLE_NOW;

/** Submissions (a typical page: two rows of four clips). */
export const PLACEHOLDER_CLIPS = sampleClips.slice(0, 8);

/** Everything Earnings shows. */
export const PLACEHOLDER_EARNINGS = {
  summary: sampleCreatorSummary,
  clips: sampleClips,
  rounds: sampleRounds,
  withdrawals: sampleWithdrawals,
  account: samplePayoutAccount,
  withdrawnTodayCents: SAMPLE_WITHDRAWN_TODAY_CENTS,
  identityVerified: SAMPLE_IDENTITY_VERIFIED,
  verifiedName: SAMPLE_VERIFIED_NAME,
  banks: NIGERIAN_BANKS,
  first: false,
  ngnPerUsd: SAMPLE_NGN_PER_USD,
  feeNaira: SAMPLE_TRANSFER_FEE_NGN,
  now: SAMPLE_NOW,
  initialTab: "unlocking" as const,
};
