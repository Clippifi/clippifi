import { BrandDashboard } from "@/components/app/brand-dashboard";
import { LoadingProvider } from "@/components/app/loadable";
import { PLACEHOLDER_BUDGETS, PLACEHOLDER_PERF, PLACEHOLDER_PREVIOUS } from "@/lib/placeholders";

// Brand Home while it loads: the real dashboard in loading mode (DESIGN.md → Loading), so every
// card, number and bar keeps its exact place when the data arrives.
export default function Loading() {
  return (
    <LoadingProvider>
      <BrandDashboard
        greeting="Good morning, Studio Nine"
        ranges={{ "7d": PLACEHOLDER_PERF, "30d": PLACEHOLDER_PERF, all: PLACEHOLDER_PERF }}
        previous={{ "7d": PLACEHOLDER_PREVIOUS, "30d": PLACEHOLDER_PREVIOUS, all: null }}
        attention={{ toReview: 5, overdue: 1, lowBudgets: 0, lowBudgetHref: "/b/campaigns", paymentsDue: 1 }}
        budgets={PLACEHOLDER_BUDGETS}
      />
    </LoadingProvider>
  );
}
