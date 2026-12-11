import { Skeleton } from "@/components/ui/skeleton";

// The page's shape while it loads: the same boxes, chart and lists, so nothing jumps when it arrives.
export default function AnalyticsLoading() {
  return (
    <div className="flex flex-col gap-6 pt-2" aria-busy>
      <Skeleton className="h-9 w-40" />
      <div className="flex gap-2">
        <Skeleton className="h-9 w-44 rounded-full" />
        <Skeleton className="h-9 w-48 rounded-full" />
        <Skeleton className="h-9 w-36 rounded-full" />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-32 rounded-inner" />
        ))}
      </div>
      <Skeleton className="h-80 rounded-card" />
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        <Skeleton className="h-96 rounded-card" />
        <Skeleton className="h-96 rounded-card" />
      </div>
    </div>
  );
}
