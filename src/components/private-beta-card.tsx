"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DOOR_BUTTON, DOOR_LINK, DoorHeading } from "@/components/front-door";
import { CheckCircle } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { WaitlistForm } from "@/components/waitlist-form";
import { useTabState } from "@/hooks/use-tab-state";

const never = () => () => {};

/** The email just put on the waitlist. Kept in the tab, never in the address. */
export const useWaitlistEmail = () => useTabState("clippifi:waitlist:email", "");

/**
 * What someone without an invite sees. "details": they tried to sign in, so we have their email
 * and ask only for the rest. "done": they're on the list. Otherwise the whole form.
 */
export function PrivateBetaCard({ step }: { step: "details" | "done" | null }) {
  const router = useRouter();
  const [email, setEmail] = useWaitlistEmail();
  // The saved email is only readable in the browser; until then, keep the shape of this step.
  const ready = useSyncExternalStore(never, () => true, () => false);
  const joined = (value: string) => {
    setEmail(value);
    router.replace("/private-beta?step=done");
  };
  const you = email ? <span className="font-medium wrap-anywhere text-black">{email}</span> : "you";

  if (step === "done") {
    return (
      <div role="status" className="flex w-full flex-col items-center">
        <CheckCircle className="mb-5 size-14 text-green-600" />
        <DoorHeading title="You're on the list">We&apos;ll email {you} when your invite is ready.</DoorHeading>
        <Button asChild className={`${DOOR_BUTTON} mt-8 max-w-sm`}>
          <Link href="/">Back to home</Link>
        </Button>
      </div>
    );
  }

  if (step === "details" && (email || !ready)) {
    return (
      <>
        <DoorHeading title="We're in private beta">
          You&apos;re on the waitlist now. We&apos;ll email {you} when your invite is ready.
        </DoorHeading>
        <div className="mt-8 w-full max-w-sm">
          <WaitlistForm onBand knownEmail={email} onJoined={joined} />
        </div>
        <p className="mt-8 text-center text-sm text-black/70">
          Wrong email?{" "}
          <Link href="/login" className={DOOR_LINK}>
            Use another one
          </Link>
        </p>
      </>
    );
  }

  return (
    <>
      <DoorHeading title="We're in private beta">
        Clippifi is open to invited creators and brands for now. Join the waitlist and we&apos;ll email you as soon as there&apos;s a spot.
      </DoorHeading>
      <div className="mt-8 w-full max-w-sm">
        <WaitlistForm onBand onJoined={joined} />
      </div>
      <p className="mt-8 text-center text-sm text-balance text-black/70">
        Already invited?{" "}
        <Link href="/login" className={DOOR_LINK}>
          Sign in
        </Link>{" "}
        with the email we invited.
      </p>
    </>
  );
}
