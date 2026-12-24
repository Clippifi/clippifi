"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { UserAvatar } from "@/components/app/user-avatar";
import { Close, Menu } from "@/components/icons";
import Logo from "@/components/Logo";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const LINKS = [
  { label: "How it works", href: "/#how-it-works" },
  { label: "For creators", href: "/#creators" },
  { label: "For brands", href: "/#brands" },
  { label: "Questions", href: "/#faq" },
];

/**
 * The public site's nav bar: a floating glass bar with the logo left, links centred, and one account
 * pill right (user, 2026-12-24). The pill is the way in for everyone: "Log in", or the person's photo
 * (their gradient without one) and "Dashboard". The waitlist button lives in the hero only.
 * onBand: it lies over the yellow hero instead of taking its own space.
 * The header's height is fixed, so the open phone menu hangs over the page and never pushes it.
 */
export default function Navbar({ onBand = false }: { onBand?: boolean }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);
  const glass = onBand && !scrolled && !open;

  return (
    <header className={cn("sticky top-3 z-50 h-16 px-3 sm:top-4 sm:h-18 sm:px-6", onBand ? "-mb-16 sm:-mb-18" : "mt-3 sm:mt-4")}>
      <div
        className={cn(
          "mx-auto max-w-[96rem] inset-ring backdrop-blur-xl transition-[background-color,box-shadow] duration-300",
          open ? "rounded-3xl" : "rounded-full",
          glass
            ? "bg-white/45 inset-ring-white/60"
            : "bg-white/85 shadow-[0_0.5rem_2rem_-0.75rem_rgb(0_0_0/0.22)] inset-ring-black/5 dark:bg-[#18181b]/85 dark:inset-ring-white/10",
        )}
      >
        <div className="grid h-16 grid-cols-[1fr_auto] items-center pr-2 pl-5 sm:h-18 sm:pr-3 sm:pl-7 lg:grid-cols-[1fr_auto_1fr]">
          <Link href="/" className="flex items-center gap-2 justify-self-start">
            <Logo className="size-8" />
            <span className={cn("text-xl font-semibold tracking-tight", glass ? "text-brand-foreground" : "text-foreground")}>Clippifi</span>
          </Link>
          <NavLinks glass={glass} />
          <div className="flex items-center gap-1 justify-self-end">
            <AccountPill glass={glass} />
            <button
              type="button"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="site-menu"
              onClick={() => setOpen((v) => !v)}
              className={cn("flex size-11 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-focus lg:hidden", glass ? "text-brand-foreground" : "text-foreground")}
            >
              {open ? <Close className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>

        {open && (
          <nav id="site-menu" aria-label="Main" className="flex flex-col gap-1 px-3 pb-3 lg:hidden">
            {LINKS.map((link) => (
              <Link key={link.href} href={link.href} onClick={() => setOpen(false)} className="flex h-12 items-center rounded-full px-4 text-base font-medium text-foreground transition-colors hover:bg-default">
                {link.label}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
}

/** Links with one soft highlight that slides to the link you point at (idea: 21st.dev component 45733). */
function NavLinks({ glass }: { glass: boolean }) {
  const id = useId();
  const still = useReducedMotion();
  const [at, setAt] = useState<string | null>(null);
  return (
    <nav aria-label="Main" className="hidden lg:block" onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)}>
      <ul className="flex items-center gap-1">
        {LINKS.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              onPointerEnter={() => setAt(link.href)}
              onFocus={() => setAt(link.href)}
              className={cn("relative isolate flex h-11 items-center rounded-full px-5 text-base font-medium outline-none focus-visible:ring-2 focus-visible:ring-focus", glass ? "text-brand-foreground" : "text-foreground")}
            >
              {at === link.href && (
                <motion.span
                  layoutId={id}
                  aria-hidden
                  transition={still ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34, mass: 0.8 }}
                  className={cn("absolute inset-0 -z-10 rounded-full", glass ? "bg-white/60" : "bg-default")}
                />
              )}
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function AccountPill({ glass }: { glass: boolean }) {
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user;
  return (
    <Link
      href={user ? "/c" : "/login"}
      // Hidden, but keeping its place, until we know who it is: it never flips from "Log in" to "Dashboard".
      className={cn(
        "flex h-12 min-w-28 items-center justify-center gap-2.5 rounded-full text-base font-semibold outline-none transition-[background-color,opacity,scale] duration-150 focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.98] sm:h-13",
        glass ? "bg-white text-brand-foreground shadow-[0_0.125rem_0.5rem_-0.125rem_rgb(0_0_0/0.18)] hover:bg-white/80" : "bg-default text-foreground hover:bg-default-hover",
        user ? "pr-5 pl-1.5 sm:pr-6" : "px-7",
        isPending && !user && "opacity-0",
      )}
    >
      {user && <UserAvatar user={user} className="size-9 sm:size-10" />}
      {user ? "Dashboard" : "Log in"}
    </Link>
  );
}
