import Link from "next/link";
import { WaitlistForm } from "@/components/waitlist-form";

/** White melts into the brand yellow that carries the end of the page. It starts in the space under the section above. */
export function Melt() {
  return <div aria-hidden className="pointer-events-none -mt-section h-[clamp(20rem,42vw,46rem)] melt [--melt-to:to_top]" />;
}

export function Copy({ privateBeta, className = "" }: { privateBeta: boolean; className?: string }) {
  return (
    <div className={className}>
      <h2 className="text-title font-semibold text-balance text-black">Your next clip could pay.</h2>
      <p className="mt-4 text-lede text-balance text-black/70">
        {privateBeta ? "We're letting people in a few at a time. Get on the list." : "Join free, as a creator or a brand."}
      </p>
      <div className="mt-8">
        {privateBeta ? (
          <WaitlistForm compact onBand />
        ) : (
          <div className="flex justify-center gap-3">
            <Link href="/login" className="rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-ink/90">
              Start earning
            </Link>
            <Link href="/login" className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-black transition-colors hover:bg-white/80">
              Run a campaign
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
