"use client";

import { useId, useState } from "react";
import { FormField, textareaClass } from "@/components/app/form-field";
import { ResponsiveDialog } from "@/components/app/responsive-dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { rejectReady, SOMETHING_ELSE } from "@/lib/review";
import { cn } from "@/lib/utils";

/** Chips you toggle on and off (rule chips, report reasons): charcoal when picked. Rules can wrap, so not pills. */
export function ChoiceChip({ picked, onToggle, children }: { picked: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={picked}
      onClick={onToggle}
      className={cn(
        "inline-flex min-h-10 items-center rounded-inner px-4 py-2 text-left text-small font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-focus/50",
        picked ? "bg-foreground text-background" : "bg-default text-foreground hover:bg-default/70",
      )}
    >
      {children}
    </button>
  );
}

// "Which rule did it miss?": a rejection always points at the campaign's written rules, which
// is what our policy asks (plan D12). Pick one or more; a note is needed only for "Something else".
export function RejectDialog({
  open,
  onOpenChange,
  creatorName,
  rules,
  onReject,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  creatorName: string;
  rules: string[];
  onReject: (picked: string[], note: string) => void;
}) {
  const noteId = useId();
  const [picked, setPicked] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const ready = rejectReady(picked, note);
  const noteRequired = picked.includes(SOMETHING_ELSE);

  const toggle = (rule: string) => setPicked((p) => (p.includes(rule) ? p.filter((r) => r !== rule) : [...p, rule]));
  const close = (next: boolean) => {
    onOpenChange(next);
    if (!next) {
      setPicked([]);
      setNote("");
    }
  };

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={close}
      title="Which rule did it miss?"
      description={`${creatorName} sees this, so they can post a fixed clip.`}
      footer={
        <>
          <Button variant="secondary" onClick={() => close(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={!ready.ok}
            onClick={() => {
              onReject(picked, note.trim());
              close(false);
            }}
          >
            {ready.ok ? "Reject clip" : ready.label}
          </Button>
        </>
      }
    >
      <div role="group" aria-label="Rules the clip missed" className="flex flex-wrap gap-2">
        {[...rules, SOMETHING_ELSE].map((rule) => (
          <ChoiceChip key={rule} picked={picked.includes(rule)} onToggle={() => toggle(rule)}>
            {rule}
          </ChoiceChip>
        ))}
      </div>
      <FormField label="Note" htmlFor={noteId} hint={noteRequired ? "Required" : "Optional"} help="The creator sees this.">
        <Textarea
          id={noteId}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={280}
          rows={3}
          placeholder={noteRequired ? "What should they fix?" : "Anything else they should know"}
          className={textareaClass}
        />
      </FormField>
    </ResponsiveDialog>
  );
}
