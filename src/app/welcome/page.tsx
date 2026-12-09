import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import Logo from "@/components/Logo";
import { NameForm } from "@/components/app/name-form";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Welcome — Clippifi" };

// After the first email-code sign-in: one question, then the app. Google sign-ins bring a name
// and never land here; anyone who already has one goes straight on.
export default async function WelcomePage() {
  const { user } = await requireSession();
  if (user.name.trim()) redirect("/c");

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 bg-background p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <Link href="/" className="flex items-center gap-2 self-center font-semibold">
          <Logo className="h-7 w-7" />
          Clippifi
        </Link>
        <section className="flex flex-col gap-5 rounded-card bg-card p-6">
          <div className="flex flex-col gap-1">
            <h1 className="text-section font-bold tracking-[-0.02em]">What should we call you?</h1>
            <p className="text-small text-muted-foreground">You can change it later in Settings.</p>
          </div>
          <NameForm mode="welcome" />
        </section>
      </div>
    </main>
  );
}
