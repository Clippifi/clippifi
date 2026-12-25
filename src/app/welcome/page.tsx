import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DoorHeading, FrontDoor } from "@/components/front-door";
import { NameForm } from "@/components/app/name-form";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Welcome", robots: { index: false } };

// After the first email-code sign-in: one question, then the app. Google sign-ins bring a name
// and never land here; anyone who already has one goes straight on.
export default async function WelcomePage() {
  const { user } = await requireSession();
  if (user.name.trim()) redirect("/c");

  return (
    <FrontDoor>
      <DoorHeading title="What should we call you?">You can change it later in Settings.</DoorHeading>
      <div className="mt-8 w-full max-w-sm">
        <NameForm mode="welcome" />
      </div>
    </FrontDoor>
  );
}
