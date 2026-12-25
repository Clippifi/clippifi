import type { Metadata } from "next";
import { FrontDoor } from "@/components/front-door";
import { PrivateBetaCard } from "@/components/private-beta-card";

export const metadata: Metadata = { title: "Private beta", robots: { index: false } };

// Where anyone without an invite lands. Signing in with an email code arrives at ?step=details;
// a refused Google sign-in arrives with error=WAITLISTED, its name and email already saved.
export default async function PrivateBetaPage({ searchParams }: PageProps<"/private-beta">) {
  const { step, error } = await searchParams;
  return (
    <FrontDoor>
      <PrivateBetaCard step={error === "WAITLISTED" || step === "done" ? "done" : step === "details" ? "details" : null} />
    </FrontDoor>
  );
}
