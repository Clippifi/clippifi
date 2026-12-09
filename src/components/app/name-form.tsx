"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTabState } from "@/hooks/use-tab-state";
import { authClient } from "@/lib/auth-client";
import { NAME_MAX, cleanName, nameProblem } from "@/lib/display-name";

const fieldClass = "h-11 w-full rounded-inner border-hairline bg-transparent px-3.5 text-body dark:bg-transparent";

/**
 * One name field. "welcome": right after the first email-code sign-in (Continue, or Skip for now).
 * "settings": change it later (Save, only once it changed).
 */
export function NameForm({ mode, current = "" }: { mode: "welcome" | "settings"; current?: string }) {
  const router = useRouter();
  // Kept in the tab, so a reload doesn't lose what was typed. Cleared once saved.
  const [text, setText, clear] = useTabState(`clippifi:name:${mode}`, current);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const problem = nameProblem(text);
  const changed = cleanName(text) !== cleanName(current);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (problem || saving) return;
    setSaving(true);
    const { error } = await authClient.updateUser({ name: cleanName(text) });
    setSaving(false);
    if (error) {
      toast.error("Couldn't save your name. Try again.");
      return;
    }
    clear();
    if (mode === "welcome") {
      router.push("/c");
    } else {
      toast.success("Name saved.");
      setTried(false);
    }
    router.refresh();
  }

  const showProblem = tried && problem;
  return (
    <form onSubmit={save} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-2">
        <label htmlFor={`name-${mode}`} className="text-small font-semibold">
          {mode === "welcome" ? "Your name" : "Name"}
        </label>
        <Input
          id={`name-${mode}`}
          autoComplete="name"
          autoFocus={mode === "welcome"}
          maxLength={NAME_MAX + 10}
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-invalid={Boolean(showProblem) || undefined}
          aria-describedby={`name-${mode}-note`}
          className={fieldClass}
        />
        {/* Space kept for the one line, so nothing jumps. */}
        <p id={`name-${mode}-note`} aria-live="polite" className={showProblem ? "min-h-[1.125rem] text-caption text-destructive" : "min-h-[1.125rem] text-caption text-muted-foreground"}>
          {showProblem ? problem : "Your name or the name you post under."}
        </p>
      </div>
      <div className="flex justify-end gap-2">
        {mode === "welcome" ? (
          <>
            <Button type="button" variant="ghost" onClick={() => router.push("/c")}>
              Skip for now
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Continue"}
            </Button>
          </>
        ) : (
          <Button type="submit" variant="secondary" disabled={!changed || saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        )}
      </div>
    </form>
  );
}
