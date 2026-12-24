import Image from "next/image";
import Link from "next/link";
import { WaitlistForm } from "@/components/waitlist-form";

/**
 * Landing hero (private-docs/web-design/landing, hero D "The big crowd", user's pick 2026-12-24):
 * the headline on brand yellow, and a crowd trading below on ground that is the same yellow. The
 * picture is colour-matched to `brand` and its empty top runs up behind the copy, so there is no edge.
 */
export default function Hero({ privateBeta = false }: { privateBeta?: boolean }) {
  return (
    <section className="overflow-hidden bg-brand">
      <div className="relative z-10 mx-auto max-w-3xl px-4 pt-8 text-center sm:px-6 sm:pt-12">
        <h1 className="animate-fade-in-up text-[2.6rem] leading-[1.02] font-semibold tracking-[-0.04em] text-balance text-brand-foreground sm:text-6xl lg:text-[4.25rem]">
          The clipping marketplace for brands and creators.
        </h1>
        <p className="animate-fade-in-up mx-auto mt-4 max-w-[34rem] text-lg text-balance text-black/70" style={{ animationDelay: "100ms" }}>
          Brands launch campaigns. Creators post clips on TikTok. We count the real views, and every one of them pays.
        </p>

        <div className="animate-fade-in-up mx-auto mt-6 max-w-[31rem]" style={{ animationDelay: "200ms" }}>
          {privateBeta ? (
            <div id="waitlist" className="scroll-mt-24">
              <WaitlistForm compact onBand />
            </div>
          ) : (
            <div className="flex justify-center gap-3">
              <Link href="/login" className="rounded-full bg-brand-foreground px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-foreground/90">
                Start earning
              </Link>
              <Link href="/login" className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-brand-foreground transition-colors hover:bg-white/80">
                Run a campaign
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* The crowd starts 29% down the picture (about 16vw), so it's pulled up by a little less. */}
      <div className="pointer-events-none relative -mt-[9.5rem] h-[38rem] mask-t-from-75% mask-t-to-98% sm:-mt-[14vw] sm:aspect-video sm:h-auto">
        <Image
          src="/landing/crowd.webp"
          alt="A crowd of creators and brand people meeting, shaking hands and trading in an open yellow space"
          fill
          priority
          sizes="(max-width: 40rem) 68rem, 100vw"
          className="object-cover object-[70%_50%] sm:object-center"
        />
      </div>
    </section>
  );
}
