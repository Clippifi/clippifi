import type { ReactNode } from "react";
import Link from "next/link";
import Logo from "@/components/Logo";
import CrowdHeads from "@/components/landing/CrowdHeads";
import Wire from "@/components/landing/ending/Wire";
import { PAPER } from "@/components/landing/texture/paper";

/** Fields and buttons, the same as in the landing hero: see-through on yellow, solid on the paper card below. */
export const DOOR_FIELD =
  "h-12 w-full rounded-full border-black/10 bg-(--door-field,rgb(255_255_255/0.6)) px-5 text-base text-brand-foreground placeholder:text-black/60 hover:bg-(--door-field-hover,rgb(255_255_255/0.7))! focus:bg-white! sm:text-base";
export const DOOR_BUTTON = "h-12 w-full bg-ink text-base text-white hover:bg-ink/90";
export const DOOR_LINK = "font-medium text-black transition-colors hover:text-black/60 disabled:opacity-50";

// The clip is drawn twice, behind and in front of the paper, so the paper sits inside it.
const CLIP = "clip-on pointer-events-none absolute -top-11 right-4 h-33 w-[7.5rem] sm:right-6";

/** The pages between the website and the app (sign in, private beta, first name), in the website's design. */
export function FrontDoor({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col overflow-x-clip bg-brand text-brand-foreground">
      <header className="mx-auto flex h-16 w-full max-w-7xl shrink-0 items-center px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2 text-lg font-semibold tracking-tight text-black">
          <Logo tone="ink" className="size-8" />
          Clippifi
        </Link>
      </header>
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-6 sm:py-14">
        {/* The same paper as the card at the end of the landing page. */}
        <div className="relative mt-8 w-full max-w-[29rem]">
          <div aria-hidden className={CLIP}>
            <Wire />
          </div>
          <div className="relative isolate flex w-full max-w-[29rem] flex-col items-center rounded-card bg-linear-to-br from-white to-[#f7f5ee] px-5 pt-20 pb-10 shadow-[0_2.5rem_5rem_-1.5rem_rgb(90_70_0/0.45),0_0.25rem_0.75rem_rgb(90_70_0/0.15)] [--door-field-hover:#e9e7df] [--door-field:#efede6] sm:px-10 sm:pt-[5.5rem] sm:pb-12">
            <div aria-hidden className="absolute inset-0 -z-10 rounded-card opacity-20 mix-blend-multiply" style={{ backgroundImage: PAPER, backgroundSize: "15rem" }} />
            {children}
          </div>
          <div aria-hidden className={`${CLIP} drop-shadow-[0.2rem_0.4rem_0.3rem_rgb(0_0_0/0.25)]`}>
            <Wire front />
          </div>
        </div>
      </main>
      <CrowdHeads />
    </div>
  );
}

export function DoorHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="text-center">
      <h1 className="text-[clamp(2rem,4vw,2.625rem)] leading-[1.06] font-semibold tracking-tight text-balance text-black">{title}</h1>
      {children && <p className="mx-auto mt-3 max-w-[30rem] text-base text-balance text-black/70">{children}</p>}
    </div>
  );
}
