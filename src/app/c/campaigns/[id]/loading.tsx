import { SkeletonBox, SkeletonCard, SkeletonLine, SkeletonPage } from "@/components/app/skeletons";

// A campaign (creator view) while it loads: the hero, the earnings panel, then the rates table.
export default function Loading() {
  return (
    <SkeletonPage className="gap-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <SkeletonLine className="h-80 w-full rounded-card" />
        <SkeletonCard>
          <SkeletonLine className="h-3 w-28" />
          <SkeletonLine className="h-7 w-36" />
          <SkeletonBox className="h-28" />
          <SkeletonLine className="h-1.5 w-full rounded-full" />
          <SkeletonLine className="h-9 w-full rounded-full" />
        </SkeletonCard>
      </div>
      <SkeletonLine className="h-6 w-80 max-w-full rounded-full" />
      <SkeletonCard>
        <SkeletonLine className="h-4 w-40" />
        {Array.from({ length: 3 }, (_, i) => (
          <SkeletonLine key={i} className="h-3.5 w-full" />
        ))}
      </SkeletonCard>
    </SkeletonPage>
  );
}
