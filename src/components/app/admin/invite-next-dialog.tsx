"use client";

import { useEffect, useId, useState } from "react";
import { ResponsiveDialog } from "@/components/app/responsive-dialog";
import { Minus, Plus, Spinner } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { inviteNextAction, previewNextAction } from "@/app/actions/admin-waitlist";
import { INVITE_BATCH_MAX, type WaitlistRole } from "@/lib/admin-waitlist";
import type { WaitlistRowData } from "@/components/app/admin/waitlist-view";

type Result = { invited: number; skipped: number; emailFailed: number };
type Changed = WaitlistRowData[];

/**
 * Invite the oldest N waiting people of one role (admin plan §5b). The role comes from the page's
 * filter (pick one when it's All); the number is 1–50, default 10, capped at how many wait.
 * After sending, the dialog shows what happened, then Done.
 */
export function InviteNextDialog({
  presetRole,
  brandsOpen,
  view,
  onDone,
}: {
  presetRole: WaitlistRole | null;
  brandsOpen: boolean;
  view: { role: "all" | WaitlistRole; q: string };
  onDone: (changed: Changed, counts: Record<"waiting" | "invited" | "approved" | "all", number>) => void;
}) {
  const countId = useId();
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<WaitlistRole | null>(presetRole);
  const [n, setN] = useState(10);
  const [preview, setPreview] = useState<{ waiting: number; people: { id: string; label: string }[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  // Who would be invited, refreshed when the role or number changes.
  useEffect(() => {
    if (!open || !role) return;
    let live = true;
    previewNextAction(role, n).then((p) => live && setPreview(p));
    return () => {
      live = false;
    };
  }, [open, role, n]);

  const waiting = role && preview ? preview.waiting : 0;
  const max = Math.min(INVITE_BATCH_MAX, Math.max(waiting, 1));
  const count = Math.min(n, max);
  const brandClosed = role === "brand" && !brandsOpen;

  function openWith(next: boolean) {
    setOpen(next);
    if (next) {
      setRole(presetRole);
      setN(10);
      setResult(null);
      setError(null);
      setPreview(null);
    }
  }

  async function send() {
    if (!role) return;
    setBusy(true);
    setError(null);
    try {
      const r = await inviteNextAction(role, count, view);
      if (!r.ok) return setError(r.message);
      setResult({ invited: r.invited, skipped: r.skipped, emailFailed: r.emailFailed });
      onDone(
        r.rows.map((x) => ({ ...x, createdAt: new Date(x.createdAt).toISOString(), invitedAt: x.invitedAt ? new Date(x.invitedAt).toISOString() : null })),
        r.counts,
      );
    } catch {
      setError("Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const resultLine =
    result &&
    [
      `${result.invited} invited`,
      result.skipped ? `${result.skipped} skipped` : null,
      result.emailFailed ? `${result.emailFailed} email${result.emailFailed === 1 ? "" : "s"} didn't send` : null,
    ]
      .filter(Boolean)
      .join(" · ");

  return (
    <>
      <Button size="sm" className="h-9 md:h-9" onClick={() => openWith(true)}>
        Invite next
      </Button>
      <ResponsiveDialog
        open={open}
        onOpenChange={openWith}
        title={result ? "Invites sent" : "Invite the next people"}
        description={result ? undefined : "Oldest on the waitlist first. Each gets an email."}
        footer={
          result ? (
            <div className="flex justify-end">
              <Button onClick={() => openWith(false)}>Done</Button>
            </div>
          ) : (
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => openWith(false)} disabled={busy}>
                Cancel
              </Button>
              <Button onClick={send} disabled={busy || !role || waiting === 0 || brandClosed}>
                {busy && <Spinner className="animate-spin" />}
                {!role ? "Pick creators or brands" : waiting === 0 ? "No one waiting" : `Invite ${count}`}
              </Button>
            </div>
          )
        }
      >
        {result ? (
          <p className="text-body">{resultLine}</p>
        ) : (
          <>
            <Tabs value={role ?? ""} onValueChange={(v) => setRole(v as WaitlistRole)}>
              <TabsList variant="segmented" aria-label="Who to invite" className="w-full">
                <TabsTrigger value="creator" className="flex-1">
                  Creators
                </TabsTrigger>
                <TabsTrigger value="brand" className="flex-1">
                  Brands
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="flex items-center justify-between gap-4">
              <label htmlFor={countId} className="text-small font-semibold">
                How many
              </label>
              {/* No ready-made number stepper in our registries: our buttons around a number input. */}
              <div className="flex items-center gap-2">
                <Button variant="secondary" size="icon-sm" aria-label="One fewer" disabled={count <= 1} onClick={() => setN(Math.max(1, count - 1))}>
                  <Minus />
                </Button>
                <input
                  id={countId}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={max}
                  value={count}
                  onChange={(e) => {
                    const v = Number.parseInt(e.target.value, 10);
                    if (Number.isFinite(v)) setN(Math.min(Math.max(v, 1), INVITE_BATCH_MAX));
                  }}
                  className="h-9 w-14 rounded-inner border border-hairline bg-transparent text-center text-body font-semibold tabular-nums outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                />
                <Button variant="secondary" size="icon-sm" aria-label="One more" disabled={count >= max} onClick={() => setN(Math.min(max, count + 1))}>
                  <Plus />
                </Button>
              </div>
            </div>

            {/* Space kept so the dialog doesn't jump as the preview loads. */}
            <div className="min-h-[4.5rem] rounded-inner bg-muted px-3.5 py-3 text-small" aria-live="polite">
              {!role ? (
                <span className="text-muted-foreground">Pick creators or brands.</span>
              ) : brandClosed ? (
                <span className="text-muted-foreground">Brands not open.</span>
              ) : !preview ? (
                <span className="text-muted-foreground">Loading…</span>
              ) : waiting === 0 ? (
                <span className="text-muted-foreground">No one waiting.</span>
              ) : (
                <>
                  {waiting < n && <span className="mb-1 block font-semibold">Only {waiting} waiting</span>}
                  <span className="text-muted-foreground">
                    {preview.people.map((p) => p.label).join(", ")}
                    {count > preview.people.length ? ` + ${count - preview.people.length} more` : ""}
                  </span>
                </>
              )}
            </div>
            {error && (
              <p role="alert" className="text-small text-destructive">
                {error}
              </p>
            )}
          </>
        )}
      </ResponsiveDialog>
    </>
  );
}
