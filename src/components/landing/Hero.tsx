import Link from "next/link";
import { WaitlistForm } from "@/components/waitlist-form";
import PrintedPhoto, { type Print } from "@/components/landing/texture/PrintedPhoto";

// Finer dots for bigger pictures, so they look the same size on every screen.
const CROWD: Print[] = [
  { src: "/landing/crowd-print-phone.avif", cells: 338, media: "(max-width: 39.99rem)" },
  { src: "/landing/crowd-print-wide.avif", cells: 594, media: "(min-width: 100rem)" },
  { src: "/landing/crowd-print.avif", cells: 406 },
];

/**
 * Landing hero (private-docs/web-design/landing, hero D "The big crowd", user's pick 2026-12-24):
 * the headline on brand yellow, and a crowd trading below on ground that is the same yellow. The
 * picture is colour-matched to `brand` and its empty top runs up behind the copy, so there is no edge.
 */
export default function Hero({ privateBeta = false }: { privateBeta?: boolean }) {
  return (
    <>
    <section className="-mt-16 overflow-hidden bg-brand pt-16">
      <div className="relative z-10 mx-auto max-w-5xl px-4 pt-8 text-center sm:px-6 sm:pt-12">
        <h1 className="animate-fade-in-up text-display font-semibold text-balance text-brand-foreground">
          The clipping marketplace for brands and creators.
        </h1>
        <p className="animate-fade-in-up mx-auto mt-4 max-w-[34rem] text-lg text-balance text-black/70" style={{ animationDelay: "100ms" }}>
          Brands launch campaigns. Creators post clips on TikTok. We count the real views, and creators get paid for them.
        </p>

        <div className="animate-fade-in-up mx-auto mt-6 max-w-[31rem]" style={{ animationDelay: "200ms" }}>
          {privateBeta ? (
            <div id="waitlist" className="scroll-mt-24">
              <WaitlistForm compact onBand />
            </div>
          ) : (
            <div className="flex justify-center gap-3">
              <Link href="/login" className="rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-ink/90">
                Start earning
              </Link>
              <Link href="/login" className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-brand-foreground transition-colors hover:bg-white/80">
                Run a campaign
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* The picture grows with the window's height, about 25% past the size where the whole crowd fits
          above the fold (user, 2026-12-24: 2.65 looked too zoomed out, full width too zoomed in). The
          people take up 67% of its height; everything above them needs about 30rem. Its sides fade
          out, so when it's narrower than the screen the ground still melts into the page. Its empty top
          (27%) runs up behind the copy. On phones it's a close-up instead. */}
      <div className="pointer-events-none relative mx-auto -mt-[9.5rem] h-[38rem] mask-t-from-75% mask-t-to-98% mask-b-from-96% mask-b-to-100% sm:-mt-[calc(var(--crowd)*0.145)] sm:aspect-video sm:h-auto sm:w-(--crowd) sm:mask-x-from-93% sm:mask-x-to-100% sm:[--crowd:min(100vw,max(68rem,(100svh-32rem)*3.35))]">
        <PrintedPhoto
          photo="/landing/marketplace-crowd.webp"
          prints={CROWD}
          alt="A crowd of creators and brand people meeting, shaking hands and trading in an open yellow space"
          priority
          wander
          reach={13}
          className="ink-in object-[70%_50%] [--ink-at:58%_73%] sm:object-center sm:[--ink-at:65%_73%]"
        />
      </div>
    </section>
      {/* The floor carries on past the crowd and melts into the white page over a long stretch; the next
          section starts on its last pale part, so there is no edge and no empty gap. */}
      <div aria-hidden className="pointer-events-none relative -mb-[clamp(6rem,13vw,15rem)] h-[clamp(20rem,42vw,46rem)] melt" />
    </>
  );
}
