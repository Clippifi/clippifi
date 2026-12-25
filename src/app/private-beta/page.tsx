import type { Metadata } from "next";
import Link from "next/link";
import { DOOR_LINK, DoorHeading, FrontDoor } from "@/components/front-door";
import { WaitlistForm } from "@/components/waitlist-form";

export const metadata: Metadata = { title: "Private beta", robots: { index: false } };

// Where anyone without an invite lands: a signed-in person who isn't approved, an email
// code request for an address that isn't approved, or a blocked Google sign-in.
export default async function PrivateBetaPage({ searchParams }: PageProps<"/private-beta">) {
  const { email } = await searchParams;
  return (
    <FrontDoor>
      <DoorHeading title="We're in private beta">
        Clippifi is open to invited creators and brands for now. Join the waitlist and we&apos;ll email you as soon as there&apos;s a spot.
      </DoorHeading>
      <div className="mt-8 w-full max-w-sm">
        <WaitlistForm onBand defaultEmail={typeof email === "string" ? email : ""} />
      </div>
      <p className="mt-8 text-center text-sm text-balance text-black/70">
        Already invited?{" "}
        <Link href="/login" className={DOOR_LINK}>
          Sign in
        </Link>{" "}
        with the email we invited.
      </p>
    </FrontDoor>
  );
}
