"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { DOOR_BUTTON, DOOR_FIELD } from "@/components/front-door";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTabState } from "@/hooks/use-tab-state";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { NAME_MAX, cleanName, nameProblem } from "@/lib/display-name";

const fieldClass = "h-11 w-full rounded-inner border-separator bg-transparent px-3.5 text-body dark:bg-transparent";

/**
 * One name field. "welcome": right after the first email-code sign-in (Continue, or Skip for now).
 * "settings": change it later (Save, only once it changed).
 */
export function NameForm({ mode, current = "" }: { mode: "welcome" | "settings"; current?: string }) {
  const router = useRouter();
  // Kept in the tab, so a reload doesn't lose what was typed. Cleared once saved.
  const [text, setText, clear] = useTabState(`clippifi:name:${mode}`, current);
  const welcome = mode === "welcome";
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
        <label htmlFor={`name-${mode}`} className={welcome ? "sr-only" : "text-small font-medium"}>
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
          placeholder={welcome ? "Your name" : undefined}
          className={welcome ? DOOR_FIELD : fieldClass}
        />
        {/* Space kept for the one line, so nothing jumps. */}
        <p id={`name-${mode}-note`} aria-live="polite" className={cn("min-h-[1.125rem]", welcome ? "text-center text-sm" : "text-caption", showProblem ? (welcome ? "font-medium text-red-700" : "text-danger") : welcome ? "text-black/70" : "text-muted")}>
          {showProblem ? problem : "Your name or the name you post under."}
        </p>
      </div>
      <div className={welcome ? "flex flex-col items-center gap-2" : "flex justify-end gap-2"}>
        {welcome ? (
          <>
            <Button type="submit" disabled={saving} className={DOOR_BUTTON}>
              {saving ? "Saving…" : "Continue"}
            </Button>
            <Button type="button" variant="ghost" onClick={() => router.push("/c")} className="text-black hover:bg-black/5">
              Skip for now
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
