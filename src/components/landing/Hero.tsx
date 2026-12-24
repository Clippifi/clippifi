import Image from "next/image";
import Link from "next/link";
import { CheckCircle } from "@/components/icons";
import { WaitlistForm } from "@/components/waitlist-form";

/**
 * Landing hero (private-docs/web-design/landing, direction B): a brand-yellow band with the headline
 * centred, the two ways in, and a real creator moment with the numbers Clippifi shows her. On large
 * screens the band stays put and the page's white sheet slides up over the photo as you scroll.
 * The photo is a still from a licensed stock clip (Pexels); the chips are sample figures.
 */
export default function Hero({ privateBeta = false }: { privateBeta?: boolean }) {
  return (
    <section className="bg-brand lg:sticky lg:top-16">
      <div className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 sm:pt-16 lg:px-8 lg:pt-20">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="animate-fade-in-up text-[2.75rem] leading-[1.05] font-semibold tracking-[-0.035em] text-balance text-slate-900 sm:text-6xl lg:text-[4.25rem]">
            The clipping marketplace for brands and creators.
          </h1>
          <p className="animate-fade-in-up mx-auto mt-5 max-w-xl text-lg text-pretty text-black/70" style={{ animationDelay: "100ms" }}>
            Brands launch campaigns. Creators post clips on TikTok. We count the real views, and every one of them pays.
          </p>

          <div className="animate-fade-in-up mx-auto mt-8 max-w-lg" style={{ animationDelay: "200ms" }}>
            {privateBeta ? (
              <div id="waitlist" className="scroll-mt-24">
                <WaitlistForm compact onBand />
              </div>
            ) : (
              <div className="flex flex-col justify-center gap-3 sm:flex-row">
                <Link href="/login" className="rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800">
                  Start earning
                </Link>
                <Link href="/login" className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-900 transition-colors hover:bg-white/80">
                  Run a campaign
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* The photo runs under the white sheet that follows the hero, so only its top shows at first. */}
        <div className="animate-fade-in-up relative mx-auto mt-12 max-w-5xl sm:mt-16" style={{ animationDelay: "300ms" }}>
          <div className="relative aspect-[4/5] overflow-hidden rounded-t-card sm:aspect-[16/8]">
            <Image
              src="/landing/hero-creator.jpg"
              alt="A creator recording a clip at her desk, with a microphone and her phone on a tripod"
              fill
              priority
              sizes="(min-width: 64rem) 64rem, 100vw"
              className="object-cover object-[62%_center] sm:object-center"
            />
          </div>

          <Chip className="top-6 right-4 sm:top-10 sm:right-10" label="Views today" value="+18,240" />
          <Chip
            className="right-4 bottom-20 sm:right-24 sm:bottom-24"
            label="Earned this week"
            value={<span className="bg-linear-to-t from-brand-400 from-40% to-transparent to-40% px-0.5">$42.10</span>}
          />
          <Chip
            className="bottom-20 left-4 hidden sm:bottom-16 sm:left-10 sm:flex"
            label="Approved by"
            value={
              <span className="flex items-center gap-1.5 text-base">
                <CheckCircle className="size-4 text-green-600" />
                Studio Nine
              </span>
            }
          />
        </div>
      </div>
    </section>
  );
}

/** A small card with one number, styled like the cards in the app. */
function Chip({ className, label, value }: { className: string; label: string; value: React.ReactNode }) {
  return (
    <div className={`absolute flex flex-col gap-0.5 rounded-inner bg-white px-4 py-3 shadow-[0_0.75rem_2rem_-0.75rem_rgb(0_0_0/0.35)] ${className}`}>
      <span className="text-caption text-slate-500">{label}</span>
      <span className="text-xl leading-7 font-semibold tracking-tight text-slate-900 tabular-nums">{value}</span>
    </div>
  );
}
