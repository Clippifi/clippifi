"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTabState } from "@/hooks/use-tab-state";
import { EmptyState } from "@/components/app/empty-state";
import { Notice } from "@/components/app/notice";
import { CheckCircle, Spinner } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDay } from "@/lib/format";
import { SUPPORT_EMAIL } from "@/lib/site";
import { sameOwner } from "@/lib/withdraw";

const fieldClass = "h-11 w-full rounded-inner border-hairline bg-transparent px-3.5 text-body dark:bg-transparent";
const selectClass = `${fieldClass} data-[size=default]:h-11`;

// Switch the bank account withdrawals go to (the first one is added inside Withdraw). The bank's
// name for the account is shown; it must be the creator's own (checked quietly against the verified
// name), a fresh email code confirms the switch, and the new account receives money 48 hours later.
export function PayoutAccountForm({
  banks,
  email,
  verifiedName,
  now,
}: {
  banks: string[];
  email: string;
  verifiedName: string;
  now: Date;
}) {
  // Kept in the tab, so leaving to find the account number (or a reload) doesn't empty the form.
  const [bank, setBank] = useTabState("clippifi:payout:bank", "");
  const [number, setNumber] = useTabState("clippifi:payout:number", "");
  const [lookup, setLookup] = useState<{ key: string; name: string } | null>(null);
  const [step, setStep] = useTabState<"details" | "code" | "done">("clippifi:payout:step", "details");
  const [code, setCode] = useState("");

  const key = `${bank}:${number}`;
  const complete = bank !== "" && /^\d{10}$/.test(number);
  const resolved = complete && lookup?.key === key ? lookup.name : null;
  const checking = complete && !resolved;
  const own = resolved !== null && sameOwner(resolved, verifiedName);

  // SAMPLE: a stand-in for the bank's name lookup (Yellow Card "Resolve Bank Account") until the engine exists (E5).
  // Numbers starting with 9 come back in someone else's name, to show that case.
  useEffect(() => {
    if (!complete) return;
    const timer = setTimeout(() => setLookup({ key, name: number.startsWith("9") ? "EMEKA OKAFOR" : verifiedName.toUpperCase() }), 700);
    return () => clearTimeout(timer);
  }, [complete, key, number, verifiedName]);

  const unlockOn = formatDay(new Date(now.getTime() + 48 * 60 * 60 * 1000), "UTC");

  if (step === "done") {
    return (
      <div className="rounded-card bg-card">
        <EmptyState
          icon={<CheckCircle />}
          title="Payout account saved"
          description={`Withdrawals to ${bank} start ${unlockOn}, 48 hours from now. We've emailed you about the change.`}
          action={
            <Button asChild>
              <Link href="/c/earnings">Back to earnings</Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (step === "code") {
    return (
      <section className="flex flex-col items-center gap-4 rounded-card bg-card p-6 text-center">
        <div>
          <h2 className="text-subhead leading-6 font-semibold">Check your email</h2>
          <p className="mt-1 text-small text-muted-foreground">
            We sent a 6-digit code to <span className="font-medium text-foreground">{email}</span> to confirm this change.
          </p>
        </div>
        <InputOTP autoFocus maxLength={6} value={code} onChange={setCode} aria-label="Email code">
          <InputOTPGroup>
            {Array.from({ length: 6 }, (_, i) => (
              <InputOTPSlot key={i} index={i} />
            ))}
          </InputOTPGroup>
        </InputOTP>
        <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row">
          <Button variant="secondary" onClick={() => setStep("details")}>
            Back
          </Button>
          {/* SAMPLE: any 6 digits work until the engine checks real codes. */}
          <Button disabled={code.length !== 6} onClick={() => setStep("done")}>
            Confirm and save
          </Button>
        </div>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-4 rounded-card bg-card p-5">
        <Field label="Country">
          <Select value="NG" disabled>
            <SelectTrigger className={selectClass} aria-label="Country">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="NG">Nigeria</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-caption text-muted-foreground">More countries are coming. Your earnings stay safe in USD until yours is on.</p>
        </Field>

        <Field label="Bank">
          <Select value={bank} onValueChange={setBank}>
            <SelectTrigger className={selectClass} aria-label="Bank">
              <SelectValue placeholder="Choose your bank" />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {banks.map((b) => (
                <SelectItem key={b} value={b}>
                  {b}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field label="Account number" htmlFor="account-number">
          <Input
            id="account-number"
            inputMode="numeric"
            autoComplete="off"
            maxLength={10}
            placeholder="10 digits"
            value={number}
            onChange={(e) => setNumber(e.target.value.replace(/\D/g, ""))}
            className={`${fieldClass} tracking-wide tabular-nums`}
          />
        </Field>

        {checking && (
          <p className="flex items-center gap-2 text-small text-muted-foreground" role="status">
            <Spinner className="size-4 animate-spin" />
            Checking the account with {bank}…
          </p>
        )}
        {resolved && own && (
          <p className="flex items-center gap-2 text-small font-semibold" role="status">
            <CheckCircle className="size-4 shrink-0 text-success" />
            <span className="truncate">{resolved}</span>
          </p>
        )}
        {resolved && !own && (
          <p className="text-small text-destructive" role="status">
            Use a bank account in your name.{" "}
            <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-muted-foreground underline-offset-4 hover:underline">
              Contact Clippifi
            </a>
          </p>
        )}
      </section>

      <Notice tone="info" title="A new account receives money 48 hours after you switch.">
        We&apos;ll email you about the change.
      </Notice>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" asChild>
          <Link href="/c/earnings">Cancel</Link>
        </Button>
        <Button disabled={!own} onClick={() => setStep("code")}>
          Continue
        </Button>
      </div>
    </div>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={htmlFor} className="text-small font-semibold">
        {label}
      </label>
      {children}
    </div>
  );
}
