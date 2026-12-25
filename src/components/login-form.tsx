"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTabState } from "@/hooks/use-tab-state";
import { Spinner } from "@/components/icons";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DOOR_BUTTON, DOOR_FIELD, DOOR_LINK, DoorHeading } from "@/components/front-door";
import { Input } from "@/components/ui/input";
import { useWaitlistEmail } from "@/components/private-beta-card";
import { joinFromSignIn } from "@/app/actions/waitlist";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { authClient } from "@/lib/auth-client";

const AFTER_SIGN_IN = "/c";

// One form for sign-in and sign-up: Google, or a 6-digit code sent to the email.
// A new email address gets an account automatically.
export function LoginForm({ googleEnabled, privateBeta = false }: { googleEnabled: boolean; privateBeta?: boolean }) {
  const router = useRouter();
  // Kept in the tab: on phones, switching to the email app often reloads this page, and the
  // brand or creator should land back on "enter the code", not start over.
  const [step, setStep, clearStep] = useTabState<"email" | "code">("clippifi:login:step", "email");
  const [email, setEmail, clearEmail] = useTabState("clippifi:login:email", "");
  const [, setWaitlistEmail] = useWaitlistEmail();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<"google" | "send" | "verify" | null>(null);
  const { data: session } = authClient.useSession();

  // Already signed in: go straight to the app (or to the name question, when there's no name).
  // While a code is being checked, verifyCode decides where to go instead.
  useEffect(() => {
    if (session && busy !== "verify") router.replace(session.user.name?.trim() ? AFTER_SIGN_IN : "/welcome");
  }, [session, router, busy]);

  async function continueWithGoogle() {
    setBusy("google");
    // A blocked Google sign-in (private beta) comes back to the private beta page.
    const { error } = await authClient.signIn.social({ provider: "google", callbackURL: AFTER_SIGN_IN, errorCallbackURL: "/private-beta" });
    if (error) {
      toast.error(error.message ?? "Google sign-in isn't available right now.");
      setBusy(null);
    }
  }

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    if (!email.trim()) return;
    setBusy("send");
    const { error } = await authClient.emailOtp.sendVerificationOtp({ email: email.trim(), type: "sign-in" });
    setBusy(null);
    if (error) {
      // Not invited yet (private beta): their email goes on the waitlist, and the next page
      // asks only for what we don't have.
      if (error.status === 403) {
        setBusy("send");
        const joined = await joinFromSignIn(email.trim()).catch(() => null);
        setBusy(null);
        if (joined?.status !== "joined") {
          toast.error(joined?.message ?? "Something went wrong. Try again.");
          return;
        }
        setWaitlistEmail(email.trim());
        router.push("/private-beta?step=details");
        return;
      }
      toast.error(error.message ?? "We couldn't send a code. Try again.");
      return;
    }
    setCode("");
    setStep("code");
  }

  async function verifyCode(value: string) {
    setBusy("verify");
    const { data, error } = await authClient.signIn.emailOtp({ email: email.trim(), otp: value });
    if (error) {
      toast.error(error.message ?? "That code didn't work. Check it and try again.");
      setCode("");
      setBusy(null);
      return;
    }
    clearStep();
    clearEmail();
    // A new sign-in starts clean: nothing another account left in this browser carries over.
    // Email codes bring no name (Google does): ask once, on its own screen.
    router.push(data?.user?.name?.trim() ? AFTER_SIGN_IN : "/welcome");
    router.refresh();
  }

  if (step === "code") {
    return (
      <>
        <DoorHeading title="Check your email">
          We sent a 6-digit code to <span className="font-medium wrap-anywhere text-black">{email}</span>.
        </DoorHeading>
        <div className="mt-8 flex w-full max-w-sm flex-col items-center gap-4">
          <label htmlFor="code" className="sr-only">
            Code
          </label>
          <InputOTP id="code" maxLength={6} value={code} onChange={setCode} onComplete={verifyCode} disabled={busy === "verify"} autoFocus>
            <InputOTPGroup className="gap-2">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <InputOTPSlot key={i} index={i} className="h-14 w-10 rounded-inner border border-black/10 bg-(--door-field) text-xl font-semibold text-black data-[active=true]:bg-white sm:w-12" />
              ))}
            </InputOTPGroup>
          </InputOTP>
          <p className="text-sm text-black/70">The code expires in 10 minutes.</p>
          <Button onClick={() => verifyCode(code)} disabled={code.length !== 6 || busy === "verify"} className={DOOR_BUTTON}>
            {busy === "verify" && <Spinner className="animate-spin" />}
            Continue
          </Button>
          <p className="text-center text-sm text-black/70">
            Didn&apos;t get it?{" "}
            <button type="button" className={DOOR_LINK} onClick={() => sendCode()} disabled={busy !== null}>
              Send a new code
            </button>{" "}
            or{" "}
            <button type="button" className={DOOR_LINK} onClick={() => setStep("email")}>
              use a different email
            </button>
          </p>
        </div>
      </>
    );
  }

  return (
    <>
      <DoorHeading title="Welcome to Clippifi">{privateBeta ? "Sign in with your invite" : "Sign in or create an account"}</DoorHeading>
      <form onSubmit={sendCode} className="mt-8 flex w-full max-w-sm flex-col gap-3">
        {googleEnabled && (
          <>
            <Button variant="secondary" type="button" onClick={continueWithGoogle} disabled={busy !== null} className="h-12 w-full border border-black/15 bg-white text-base text-black hover:bg-black/5">
              {busy === "google" ? <Spinner className="animate-spin" /> : <GoogleIcon />}
              Continue with Google
            </Button>
            <p className="text-center text-sm text-black/60">or</p>
          </>
        )}
        <label htmlFor="email" className="sr-only">
          Email
        </label>
        <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required className={DOOR_FIELD} />
        <Button type="submit" disabled={busy !== null} className={DOOR_BUTTON}>
          {busy === "send" && <Spinner className="animate-spin" />}
          Continue with email
        </Button>
        <p className="mt-1 text-center text-sm text-black/70">We&apos;ll email you a code. No password needed.</p>
      </form>
      <p className="mt-8 max-w-sm text-center text-sm text-balance text-black/60">
        By continuing, you agree to our{" "}
        <Link href="/terms" className={DOOR_LINK}>
          Terms of Service
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className={DOOR_LINK}>
          Privacy Policy
        </Link>
        .
      </p>
    </>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.27c0-.79-.07-1.54-.2-2.27H12v4.29h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.87c2.26-2.09 3.58-5.17 3.58-8.64Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.08.72-2.45 1.16-4.06 1.16-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1A11.99 11.99 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.29 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.6 4.59 1.8l3.43-3.43A11.97 11.97 0 0 0 1.29 6.6l4 3.1C6.23 6.86 8.88 4.75 12 4.75Z" />
    </svg>
  );
}
