"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const HOLD_MS = 1200;

// A button you press and hold to confirm something serious (blocking, reporting). A fill grows
// while it's held; letting go early cancels. Works with a pointer, Enter or Space. Screen readers,
// voice control and switch access can only click, so a click without a hold asks "Click again to
// confirm", and a second click within a few seconds confirms.
export function HoldButton({
  children,
  onComplete,
  disabled,
  className,
}: {
  children: React.ReactNode;
  onComplete: () => void;
  disabled?: boolean;
  className?: string;
}) {
  const [holding, setHolding] = useState(false);
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const disarm = useRef<ReturnType<typeof setTimeout> | null>(null);
  const justHeld = useRef(false); // the click that ends a completed hold isn't a new click

  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  };
  const start = () => {
    if (disabled || timer.current) return;
    setHolding(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      justHeld.current = true;
      setHolding(false);
      onComplete();
    }, HOLD_MS);
  };
  const click = () => {
    if (justHeld.current) {
      justHeld.current = false;
      return;
    }
    if (disabled) return;
    if (disarm.current) clearTimeout(disarm.current);
    if (armed) {
      setArmed(false);
      onComplete();
      return;
    }
    setArmed(true);
    disarm.current = setTimeout(() => setArmed(false), 4000);
  };
  useEffect(
    () => () => {
      stop();
      if (disarm.current) clearTimeout(disarm.current);
    },
    [],
  );

  return (
    <Button
      type="button"
      variant="destructive"
      disabled={disabled}
      aria-description="Press and hold for about a second, or click twice"
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onBlur={() => {
        stop();
        setArmed(false);
      }}
      onClick={click}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !e.repeat) {
          e.preventDefault();
          start();
        }
      }}
      onKeyUp={(e) => (e.key === "Enter" || e.key === " ") && stop()}
      onContextMenu={(e) => e.preventDefault()}
      className={cn("relative overflow-hidden select-none", className)}
    >
      <span
        aria-hidden
        className={cn(
          "absolute inset-0 origin-left bg-black/20 ease-linear",
          holding ? "scale-x-100 transition-transform" : "scale-x-0 transition-none",
        )}
        style={{ transitionDuration: holding ? `${HOLD_MS}ms` : undefined }}
      />
      <span className="relative" aria-live="polite">
        {armed ? "Click again to confirm" : children}
      </span>
    </Button>
  );
}
