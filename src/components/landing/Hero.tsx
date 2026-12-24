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
    <section className="-mt-16 overflow-hidden bg-brand pt-16">
      <div className="relative z-10 mx-auto max-w-3xl px-4 pt-8 text-center sm:px-6 sm:pt-12">
        <h1 className="animate-fade-in-up text-display font-semibold text-balance text-brand-foreground">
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
      <div className="pointer-events-none relative mx-auto -mt-[9.5rem] h-[38rem] mask-t-from-75% mask-t-to-98% mask-b-from-96% mask-b-to-100% sm:-mt-[calc(var(--crowd)*0.145)] sm:aspect-video sm:h-auto sm:w-(--crowd) sm:mask-x-from-93% sm:mask-x-to-100% sm:[--crowd:min(100vw,max(68rem,(100svh-30.5rem)*3.35))]">
        <Image
          src="/landing/marketplace-crowd.webp"
          alt="A crowd of creators and brand people meeting, shaking hands and trading in an open yellow space"
          fill
          priority
          sizes="(max-width: 40rem) 68rem, 100vw"
          className="object-cover object-[70%_50%] sm:object-center"
        />
      </div>

      {/* The floor carries on past the crowd and melts into the white page: no edge between the sections. */}
      <div aria-hidden className="h-[clamp(9rem,17vw,20rem)] bg-[linear-gradient(to_bottom_in_oklab,color-mix(in_oklab,var(--color-brand)_100%,white)_0%,color-mix(in_oklab,var(--color-brand)_97%,white)_14%,color-mix(in_oklab,var(--color-brand)_88%,white)_28%,color-mix(in_oklab,var(--color-brand)_70%,white)_44%,color-mix(in_oklab,var(--color-brand)_45%,white)_60%,color-mix(in_oklab,var(--color-brand)_20%,white)_77%,color-mix(in_oklab,var(--color-brand)_5%,white)_91%,color-mix(in_oklab,var(--color-brand)_0%,white)_100%)]" />
    </section>
  );
}
