import { cn } from "@/lib/utils";
import { LoadingButton, LoadingProvider, LoadingText } from "@/components/app/loadable";
import { MoneyHero } from "@/components/app/money-hero";
import { FILTER_GAP, PageHeader } from "@/components/app/page-header";
import { SampleNotice } from "@/components/app/sample-notice";
import { DOLLARS, StatTile, StatTiles } from "@/components/app/stat-tile";
import { Bank, Calendar, ChevronDown, Plus, Timer, Wallet } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

// Billing while it loads: the page's own header and credit card in loading mode (DESIGN.md →
// Loading), then the money list's shape.
export default function Loading() {
  return (
    <LoadingProvider>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          <PageHeader title="Billing" info="Campaign budgets stay with their campaign." />
          <SampleNotice />
        </div>
        <div className="flex flex-col gap-6">
          <MoneyHero
            label="Credit"
            cents={31_240}
            action={
              <div className="grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto sm:gap-2">
                <Button variant="secondary" size="lg">
                  <Bank />
                  Withdraw
                </Button>
                <Button variant="brand" size="lg">
                  <Plus />
                  <span className="sm:hidden">Use credit</span>
                  <span className="max-sm:hidden">Use for a campaign</span>
                </Button>
              </div>
            }
          >
            <StatTiles columns={2}>
              <StatTile icon={<Timer />} label="Pending" value={null} format={DOLLARS} />
              <StatTile icon={<Wallet />} label="Withdraws to" value="GTBank ••••4821" />
            </StatTiles>
          </MoneyHero>
          <section className={cn("flex flex-col", FILTER_GAP)}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <LoadingText as="h2" className="text-subhead leading-6 font-semibold">
                Credits and withdrawals
              </LoadingText>
              <LoadingButton>
                <Button variant="outline" className="shrink-0">
                  <Calendar />
                  All time
                  <ChevronDown className="size-3.5" />
                </Button>
              </LoadingButton>
            </div>
            <ul className="flex flex-col divide-y divide-separator rounded-card bg-surface px-4 sm:px-5">
              {[
                ["Withdrawal to GTBank ••••4821", "−$150.00", "Sent"],
                ["Refund from Clip the Founders Podcast, season 2", "+$462.40", "Credited"],
              ].map(([title, amount, status]) => (
                <li key={title} className="flex items-center gap-3 py-3.5">
                  <span className="min-w-0 flex-1">
                    <LoadingText className="block truncate text-body font-medium">{title}</LoadingText>
                    <LoadingText className="block text-caption text-muted tabular-nums">Nov 6, 2026</LoadingText>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1">
                    <LoadingText className="text-body font-semibold tabular-nums">{amount}</LoadingText>
                    <LoadingButton>
                      <Badge variant="secondary">{status}</Badge>
                    </LoadingButton>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </LoadingProvider>
  );
}
