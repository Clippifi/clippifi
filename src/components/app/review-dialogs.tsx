"use client";

import { useId, useState } from "react";
import { FormField, textareaClass } from "@/components/app/form-field";
import { HoldButton } from "@/components/app/hold-button";
import { ChoiceChip } from "@/components/app/reject-dialog";
import { ResponsiveDialog } from "@/components/app/responsive-dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { formatUSD } from "@/lib/format";

/** Reasons chips plus an optional note: shared by flag and report. */
function ReasonPicker({
  reasons,
  reason,
  setReason,
  note,
  setNote,
  noteLabel,
}: {
  reasons: string[];
  reason: string | null;
  setReason: (r: string | null) => void;
  note: string;
  setNote: (n: string) => void;
  noteLabel: string;
}) {
  const noteId = useId();
  return (
    <>
      <div role="group" aria-label="Reason" className="flex flex-wrap gap-2">
        {reasons.map((r) => (
          <ChoiceChip key={r} picked={reason === r} onToggle={() => setReason(reason === r ? null : r)}>
            {r}
          </ChoiceChip>
        ))}
      </div>
      <FormField label={noteLabel} htmlFor={noteId} hint="Optional">
        <Textarea id={noteId} value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={280} className={textareaClass} />
      </FormField>
    </>
  );
}

// Flag (plan v2, V2; PRODUCT.md 2026-11-27): Clippifi checks the clip, and until it decides, only
// approval and payout wait. Views and earnings keep counting. The brand can still reject it.
export function FlagDialog({
  handle,
  open,
  onOpenChange,
  onFlag,
}: {
  handle: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onFlag: (reason: string, note: string) => void;
}) {
  const [reason, setReason] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const close = (next: boolean) => {
    onOpenChange(next);
    if (!next) {
      setReason(null);
      setNote("");
    }
  };
  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={close}
      title="Ask Clippifi to check this clip?"
      description={`We hold approval and payout for @${handle}'s clip while we check. Its views and earnings keep counting. You can still reject it.`}
      footer={
        <>
          <Button variant="secondary" onClick={() => close(false)}>
            Cancel
          </Button>
          <Button
            disabled={reason === null}
            onClick={() => {
              onFlag(reason!, note.trim());
              close(false);
            }}
          >
            {reason === null ? "Pick a reason" : "Ask Clippifi to check"}
          </Button>
        </>
      }
    >
      <ReasonPicker
        reasons={["Views look bought", "Likes or comments look fake", "Something else"]}
        reason={reason}
        setReason={setReason}
        note={note}
        setNote={setNote}
        noteLabel="What did you notice?"
      />
    </ResponsiveDialog>
  );
}

// Block (plan v2, V3 and V4): the creator can't join or submit to this brand's campaigns; their
// waiting clips are rejected, and approved clips not yet settled into their balance are taken
// back, with that money returning to the campaign. Settled money is never touched. Press and hold.
export function BlockDialog({
  handle,
  open,
  onOpenChange,
  waiting,
  approved,
  onBlock,
}: {
  handle: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  waiting: number;
  approved: { count: number; cents: number };
  onBlock: () => void;
}) {
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Block @${handle}?`}
      description="They can't join or submit to any of your campaigns. Other brands aren't affected."
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <HoldButton
            onComplete={() => {
              onBlock();
              onOpenChange(false);
            }}
          >
            Hold to block and reject
          </HoldButton>
        </>
      }
    >
      <ul className="flex flex-col gap-2 text-body">
        <li>{waiting > 0 ? `${plural(waiting, "waiting clip")} rejected ("Creator blocked").` : "No waiting clips to reject."}</li>
        <li>
          {approved.count > 0
            ? `${plural(approved.count, "clip")} you approved, not yet paid out, taken back: ${formatUSD(approved.cents)} returns to your budget.`
            : "No clips you approved are waiting to be paid out."}
        </li>
        <li className="text-muted-foreground">
          Money already paid to them stays theirs. They
          can appeal to Clippifi; if we side with them, they&apos;re paid from your campaign.
        </li>
      </ul>
    </ResponsiveDialog>
  );
}

// After approval a brand can report fraud, a policy break or a deleted post; Clippifi decides
// (FOUNDATION §5). Press and hold, like the reference.
export function ReportDialog({
  open,
  onOpenChange,
  onReport,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReport: (reason: string, note: string) => void;
}) {
  const [reason, setReason] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const close = (next: boolean) => {
    onOpenChange(next);
    if (!next) {
      setReason(null);
      setNote("");
    }
  };
  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={close}
      title="Report a problem with this clip"
      description="After approval you can report fake views, a policy break, or a post that's deleted or private. Its unpaid money is paused while Clippifi checks and decides."
      footer={
        <>
          <Button variant="secondary" onClick={() => close(false)}>
            Cancel
          </Button>
          <HoldButton
            disabled={reason === null}
            onComplete={() => {
              onReport(reason!, note.trim());
              close(false);
            }}
          >
            {reason === null ? "Pick a reason" : "Hold to report"}
          </HoldButton>
        </>
      }
    >
      <ReasonPicker
        reasons={["Fake views or fraud", "Breaks the content policy", "Post deleted or private"]}
        reason={reason}
        setReason={setReason}
        note={note}
        setNote={setNote}
        noteLabel="What did you notice?"
      />
    </ResponsiveDialog>
  );
}
