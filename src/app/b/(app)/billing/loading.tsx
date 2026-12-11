import { SkeletonCard, SkeletonHero, SkeletonPage, SkeletonHeader, SkeletonRow, SkeletonSectionTitle, SkeletonStat } from "@/components/app/skeletons";

// Billing while it loads: the credit card, then the money list.
export default function Loading() {
  return (
    <SkeletonPage>
      <SkeletonHeader />
      <SkeletonCard className="gap-4">
        <SkeletonHero />
        <div className="grid grid-cols-2 gap-3 sm:max-w-md">
          <SkeletonStat />
          <SkeletonStat />
        </div>
      </SkeletonCard>
      <section className="flex flex-col gap-3">
        <SkeletonSectionTitle />
        <SkeletonCard>
          <SkeletonRow thumb="hidden" />
          <SkeletonRow thumb="hidden" />
        </SkeletonCard>
      </section>
    </SkeletonPage>
  );
}
