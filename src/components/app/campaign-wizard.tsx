"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { parseAsString, useQueryStates } from "nuqs";
import { toast } from "sonner";
import { CampaignBanner } from "@/components/app/campaign-banner";
import { CampaignCard } from "@/components/app/campaign-card";
import { CategoryIcon, CategoryPicker } from "@/components/app/category-picker";
import { fieldClass, FormField, textareaClass } from "@/components/app/form-field";
import { Notice } from "@/components/app/notice";
import { SoundCheck } from "@/components/app/sound-check";
import { InfoTip } from "@/components/app/info-tip";
import { LinkList } from "@/components/app/link-list";
import { ThumbnailField } from "@/components/app/thumbnail-field";
import { TypeIcon, TypesPicker, typesLabel } from "@/components/app/types-picker";
import { Switch } from "@/components/animate-ui/components/radix/switch";
import { ArrowLeft, Lock, MoreHorizontal, Plus, AlertCircle } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { TagsInput, TagsInputInput, TagsInputItem, TagsInputList } from "@/components/ui/tags-input";
import { Textarea } from "@/components/ui/textarea";
import {
  BRIEF_MAX,
  draftBanner,
  draftErrors,
  draftFromCampaign,
  editDraftId,
  draftTerms,
  DRAFT_STEPS,
  EMPTY_DRAFT,
  isEmptyDraft,
  isTag,
  MAX_TAGS,
  normalizeTag,
  isFreshDraft,
  latestDraft,
  lines,
  markFreshDraft,
  filledLinks,
  NAME_MAX,
  parseDrafts,
  previewCampaign,
  readDraftsRaw,
  requiredFields,
  RULES_MAX,
  savedStep,
  viewsFor,
  storageWorks,
  storeDraft,
  type CampaignDraft,
  type DraftErrors,
  type DraftStep,
  type SavedDraft,
} from "@/lib/campaign-draft";
import { takeHomeCents } from "@/lib/campaign-math";
import { formatCompact, formatRate, formatUSD } from "@/lib/format";
import { useTabState } from "@/hooks/use-tab-state";
import { brandCampaignPage, sampleBrand } from "@/lib/sample-brand";
import { applyEdits, campaignEditsKey, editsFromDraft, readSavedEdits, type CampaignEdits } from "@/lib/campaign-sync";
import type { Campaign, CampaignType } from "@/lib/sample-data";
import { cn } from "@/lib/utils";

// The campaign wizard v2 (private-docs/docs/designs/campaign-wizard.md): full screen, the step
// bar fixed on top, the actions fixed at the bottom, a quiet summary beside the form. Four steps:
// The basics → Brief and rules → What creators earn → Review, then Fund (where the budget is
// chosen). The draft is kept on this device under its own id (?draft=) until the engine stores
// drafts (E2); "New campaign" (no id) always starts empty.

const BRIEF_EXAMPLE: Record<CampaignType, string> = {
  clipping: "Cut the sharpest 30 to 60 second moments. Hook in the first second, captions on, end on the punchline.",
  ugc: "Film yourself using it for real. Show the first moment it helped, keep it honest, under 45 seconds.",
  sound: "Use the sound in a video that fits your page. The sound has to play for at least 10 seconds.",
  logo: "Show our logo clearly for at least 3 seconds, in a video about your day.",
};

const id = (key: keyof CampaignDraft) => `cw-${key}`;
const noSubscribe = () => () => {};
const stepIndex = (s: DraftStep) => DRAFT_STEPS.findIndex((x) => x.id === s);

export function CampaignWizard(props: { brand: Campaign["brand"]; today: string }) {
  const [{ draft: draftId, campaign: editCampaign }, setIds] = useQueryStates({ draft: parseAsString, campaign: parseAsString });
  // undefined while rendering on the server: wait for the saved drafts before drawing the form.
  const raw = useSyncExternalStore(noSubscribe, readDraftsRaw, () => undefined);
  // A fresh visit gets a new draft id in the address, so Back from Fund finds it again.
  // Edit (?campaign=): one draft per campaign, filled in from it the first time (design review 3C).
  useEffect(() => {
    if (draftId) return;
    if (editCampaign) {
      const page = brandCampaignPage(editCampaign);
      const id = editDraftId(editCampaign);
      if (page && !parseDrafts(readDraftsRaw())[id]) {
        const live = page.item.status !== "draft" && page.item.status !== "awaiting_payment";
        // Start from the brand's last saved edits, if any (SAMPLE, campaign-sync).
        const saved = readSavedEdits(editCampaign);
        const draft = draftFromCampaign(applyEdits(page.item.campaign, saved), {
          category: sampleBrand.industry,
          tags: saved?.tags ?? page.tags,
          links: saved?.links ?? page.materials,
          live,
        });
        storeDraft(id, { draft, step: "basics", updatedAt: new Date().toISOString() });
      }
      if (page) {
        void setIds({ draft: id, campaign: null }, { history: "replace" });
        return;
      }
    }
    const fresh = crypto.randomUUID();
    markFreshDraft(fresh);
    void setIds({ draft: fresh, campaign: null }, { history: "replace" });
  }, [draftId, editCampaign, setIds]);

  if (raw === undefined || !draftId) return <WizardSkeleton />;
  const all = parseDrafts(raw);
  const saved = all[draftId] ?? null;
  if (!saved && !isFreshDraft(draftId)) return <MissingDraft />;
  return <Wizard key={draftId} {...props} draftId={draftId} saved={saved} other={latestDraft(all, draftId)} />;
}

function Wizard({
  brand,
  today,
  draftId,
  saved,
  other,
}: {
  brand: Campaign["brand"];
  today: string;
  draftId: string;
  saved: SavedDraft | null;
  other: { id: string; saved: SavedDraft } | null;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<CampaignDraft>(() => (saved ? { ...EMPTY_DRAFT, ...saved.draft } : EMPTY_DRAFT));
  const [step, setStep] = useState<DraftStep>(() => savedStep(saved?.step));
  const [reachedReview, setReachedReview] = useState(() => savedStep(saved?.step) === "review");
  const [fromReview, setFromReview] = useState(false);
  const [attempted, setAttempted] = useState<Set<DraftStep>>(new Set());
  const [touched, setTouched] = useState<Set<keyof CampaignDraft>>(new Set());
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [canStore] = useState(storageWorks);
  const heading = useRef<HTMLHeadingElement>(null);
  const firstPaint = useRef(true);
  const keyboardOpen = useKeyboardOpen();

  const index = stepIndex(step);
  const errors = draftErrors(draft, step, today);
  const blocked = Object.keys(errors).length > 0;
  // A field's error shows once the brand has left it, or after they tried to continue.
  const shown: DraftErrors = Object.fromEntries(
    Object.entries(errors).filter(([k]) => attempted.has(step) || touched.has(k as keyof CampaignDraft)),
  );
  const reason = attempted.has(step) ? Object.values(errors)[0] : undefined;
  const set =
    <K extends keyof CampaignDraft>(key: K) =>
    (value: CampaignDraft[K]) =>
      setDraft((d) => ({ ...d, [key]: value }));

  // Save as the brand types; an untouched (or started-over) draft isn't kept.
  const warnedFull = useRef(false);
  useEffect(() => {
    const ok = storeDraft(draftId, isEmptyDraft(draft) ? null : { draft, step, updatedAt: new Date().toISOString() });
    // Storage works but refused this save: it's full (a thumbnail is the big part).
    if (!ok && canStore && !warnedFull.current) {
      warnedFull.current = true;
      toast.error("This device is out of room for drafts", { description: "Delete an old draft or the thumbnail, or finish this one now." });
    }
  }, [draftId, draft, step, canStore]);

  // Each step change: back to the top, focus on the step's heading (screen readers hear it).
  useEffect(() => {
    if (firstPaint.current) {
      firstPaint.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  function go(to: DraftStep) {
    if (to === "review") setReachedReview(true);
    setStep(to);
  }

  function next() {
    if (blocked) {
      setAttempted((a) => new Set(a).add(step));
      document.getElementById(id(Object.keys(errors)[0] as keyof CampaignDraft))?.focus();
      return;
    }
    if (step === "review") return fund();
    if (fromReview) {
      setFromReview(false);
      return go("review");
    }
    go(DRAFT_STEPS[index + 1].id);
  }

  // Editing an existing campaign (design review 3C): back and Save return to its page.
  const editing = draft.editOf;
  const exitHref = editing ? `/b/campaigns/${encodeURIComponent(editing)}` : "/b/campaigns";
  // SAMPLE: saved edits show on the brand page and the creator page (campaign-sync) until E2.
  const [, saveEdits] = useTabState<CampaignEdits | null>(campaignEditsKey(editing || "none"), null, "device");

  function back() {
    if (index === 0) return router.push(exitHref);
    setFromReview(false);
    go(DRAFT_STEPS[index - 1].id);
  }

  function edit(s: DraftStep) {
    setFromReview(true);
    go(s);
  }

  function startOver() {
    setDraft(EMPTY_DRAFT);
    setAttempted(new Set());
    setTouched(new Set());
    setFromReview(false);
    setReachedReview(false);
    go("basics");
  }

  function saveAndExit() {
    if (!isEmptyDraft(draft)) storeDraft(draftId, { draft, step, updatedAt: new Date().toISOString() });
    toast.success("Draft saved", { description: "It's under Campaigns, in Draft." });
    router.push("/b/campaigns?show=draft");
  }

  function fund() {
    if (editing && draft.moneyLocked) {
      // A live campaign: its edits are saved, its money terms never changed (SAMPLE until E2).
      saveEdits(editsFromDraft(draft));
      storeDraft(draftId, null);
      toast.success("Changes saved");
      return router.push(exitHref);
    }
    storeDraft(draftId, { draft, step: "review", updatedAt: new Date().toISOString() });
    // Fund opens as a popup over the wizard's Review (FundDialog reads ?fund=). An edited draft
    // campaign funds itself; a new one funds its draft.
    const fundParam = editing ? encodeURIComponent(editing) : "new";
    router.push(`/b/campaigns/new?draft=${encodeURIComponent(draftId)}&fund=${fundParam}`, { scroll: false });
  }

  const primary = step === "review" ? (editing && draft.moneyLocked ? "Save changes" : "Continue to fund") : fromReview ? "Back to review" : "Continue";
  const label = DRAFT_STEPS[index].label;

  return (
    <div className="@container/wizard flex min-h-svh flex-col">
      <header className="sticky top-0 z-20 border-b border-hairline bg-background/95 backdrop-blur">
        <div className="flex h-15 items-center justify-between gap-3 px-4 md:px-6">
          {/* Top left always leaves the wizard (the draft is kept as you type); the bottom bar's Back
              steps through the wizard. Labelled on every screen size so the two never blur. */}
          <Link
            href={exitHref}
            aria-label={editing ? "Leave the wizard, back to the campaign" : "Leave the wizard, back to Campaigns"}
            className="tap-target flex shrink-0 items-center gap-1.5 text-small font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            {editing ? "Campaign" : "Campaigns"}
          </Link>

          <div className="flex min-w-0 items-center gap-3 md:gap-4">
            <span aria-live="polite" className="shrink-0 text-small whitespace-nowrap text-muted-foreground tabular-nums">
              <span className="max-md:hidden">Step {index + 1} of {DRAFT_STEPS.length}</span>
              <span className="md:hidden" aria-hidden>{index + 1}/{DRAFT_STEPS.length}</span>
              <span className="sr-only md:hidden">Step {index + 1} of {DRAFT_STEPS.length}</span>
              <span className="max-md:sr-only">
                {" "}· <span className="font-semibold text-foreground">{label}</span>
              </span>
            </span>
            <Progress index={index} reachedReview={reachedReview} onJump={(s) => (s === step ? undefined : reachedReview ? edit(s) : go(s))} />
          </div>

          <div className="flex items-center gap-1">
            <Button variant="secondary" size="sm" className="lg:hidden" onClick={() => setSummaryOpen(true)}>
              Summary
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="More" className="size-9">
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {!editing && <DropdownMenuItem onSelect={saveAndExit}>Save as draft</DropdownMenuItem>}
                <DropdownMenuItem onSelect={startOver} disabled={isEmptyDraft(draft)}>
                  Start over
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[1180px] flex-1 gap-12 px-4 pt-6 pb-40 md:px-8 md:pt-8">
        <form
          id="campaign-wizard"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            next();
          }}
          onBlur={(e) => {
            const key = e.target.id?.startsWith("cw-") ? (e.target.id.slice(3) as keyof CampaignDraft) : null;
            if (key) setTouched((t) => (t.has(key) ? t : new Set(t).add(key)));
          }}
          className={cn("mx-auto flex w-full min-w-0 flex-col gap-5", step === "review" ? "max-w-[940px]" : "max-w-[620px]")}
        >
          {!canStore && (
            <Notice tone="warning" title="This draft won't be saved on this device">
              Your browser is blocking storage. Finish in one go, or allow storage and reload.
            </Notice>
          )}
          {isEmptyDraft(draft) && other && (
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-inner bg-muted px-4 py-3 text-small">
              <span className="min-w-0">
                Unfinished campaign: <span className="font-semibold">{other.saved.draft.name.trim() || "Untitled"}</span>
              </span>
              <Link href={`/b/campaigns/new?draft=${encodeURIComponent(other.id)}`} className="tap-target font-semibold underline-offset-4 hover:underline">
                Continue it
              </Link>
            </div>
          )}

          <h1 ref={heading} tabIndex={-1} className="text-page font-bold tracking-[-0.025em] outline-none">
            {step === "basics" ? (editing ? "Edit campaign" : "New campaign") : label}
          </h1>

          {step === "basics" && <BasicsStep draft={draft} set={set} errors={shown} />}
          {step === "brief" && <BriefStep draft={draft} set={set} errors={shown} />}
          {step === "earn" && <EarnStep draft={draft} set={set} errors={shown} today={today} />}
          {step === "review" && <ReviewStep draft={draft} brand={brand} onEdit={edit} />}
        </form>

        {step !== "review" && (
          <aside aria-label="Campaign summary" className="sticky top-24 hidden w-[340px] shrink-0 self-start lg:block">
            <Summary draft={draft} />
          </aside>
        )}
      </div>

      <Drawer open={summaryOpen} onOpenChange={setSummaryOpen}>
        <DrawerContent className="px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <DrawerTitle className="sr-only">Campaign summary</DrawerTitle>
          <Summary draft={draft} className="bg-transparent p-0 pt-4" />
        </DrawerContent>
      </Drawer>

      {/* Fixed actions. Phones: the reason and Continue only, hidden while the keyboard is open. */}
      <footer className={cn("fixed inset-x-0 bottom-0 z-20 bg-card shadow-[0_-1px_0_var(--hairline)]", keyboardOpen && "max-md:hidden")}>
        <div className="flex flex-col gap-2 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:h-[68px] md:flex-row md:items-center md:justify-between md:px-6 md:py-0">
          {/* The reason's line is always there, so it never pushes the bar up when it appears. */}
          <p aria-live="polite" className="flex min-h-5 items-center gap-2 text-small text-muted-foreground">
            {reason && (
              <>
                <AlertCircle className="size-4 shrink-0 text-warning" />
                {reason}
              </>
            )}
          </p>
          <div className="flex justify-end gap-2.5">
            {index > 0 && (
              <Button type="button" variant="secondary" onClick={back} className="max-md:hidden">
                Back
              </Button>
            )}
            {/* Editing an existing campaign isn't a draft: the edit is kept on its own (edit-<id>). */}
            {!editing && (
              <Button type="button" variant="secondary" onClick={saveAndExit}>
                Save as draft
              </Button>
            )}
            {/* Grey until the step's must-haves are filled; still tappable, to say what's missing
                (wizard plan, decision 2). Funding is a core money action: brand yellow. */}
            <Button
              type="submit"
              form="campaign-wizard"
              variant={step === "review" ? "brand" : "default"}
              aria-disabled={blocked}
              className={cn(blocked && "opacity-45")}
            >
              {primary}
            </Button>
          </div>
        </div>
      </footer>
    </div>
  );
}

// Four segments; a done step (or any step, once Review is reached) can be jumped to.
function Progress({ index, reachedReview, onJump }: { index: number; reachedReview: boolean; onJump: (s: DraftStep) => void }) {
  return (
    <ol className="flex w-24 min-w-12 shrink gap-1 md:w-52">
      {DRAFT_STEPS.map((s, i) => {
        const can = i < index || reachedReview;
        return (
          <li key={s.id} className="flex-1">
            <button
              type="button"
              disabled={!can}
              onClick={() => onJump(s.id)}
              aria-label={`${s.label}${i === index ? " (this step)" : ""}`}
              aria-current={i === index ? "step" : undefined}
              className="group flex h-6 w-full items-center disabled:cursor-default"
            >
              <span className={cn("h-1.5 w-full rounded-full transition-colors", i <= index ? "bg-foreground" : "bg-muted", can && "group-hover:opacity-75")} />
            </button>
          </li>
        );
      })}
    </ol>
  );
}

type StepProps = {
  draft: CampaignDraft;
  set: <K extends keyof CampaignDraft>(key: K) => (value: CampaignDraft[K]) => void;
  errors: DraftErrors;
};

function Section({ title, hint, children }: { title?: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-card bg-card p-4 sm:p-5">
      {title && (
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-subhead leading-6 font-semibold tracking-[-0.01em]">{title}</h2>
          {hint && <span className="text-caption text-muted-foreground">{hint}</span>}
        </div>
      )}
      {children}
    </section>
  );
}

const invalid = (errors: DraftErrors, key: keyof CampaignDraft) =>
  errors[key] ? ({ "aria-invalid": true, "aria-describedby": `${id(key)}-error` } as const) : ({} as Record<string, never>);

function BasicsStep({ draft, set, errors }: StepProps) {
  return (
    <>
      <Section>
        <FormField label="Campaign name" htmlFor={id("name")} hint={`${draft.name.length}/${NAME_MAX}`} error={errors.name}>
          <Input
            id={id("name")}
            maxLength={NAME_MAX}
            autoComplete="off"
            placeholder="Clip the Founders Podcast, season 5"
            value={draft.name}
            onChange={(e) => set("name")(e.target.value)}
            className={fieldClass}
            {...invalid(errors, "name")}
          />
        </FormField>
      </Section>

      <Section title="Types and category">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Types" htmlFor={id("types")} error={errors.types}>
            <TypesPicker id={id("types")} value={draft.types} onChange={set("types")} invalid={invalid(errors, "types")} />
          </FormField>
          <FormField label="Category" htmlFor={id("category")} error={errors.category}>
            <CategoryPicker id={id("category")} value={draft.category} onChange={set("category")} invalid={invalid(errors, "category")} />
          </FormField>
        </div>
      </Section>

      <Section title="Thumbnail">
        <ThumbnailField id={id("thumbnail")} value={draft.thumbnail} onChange={set("thumbnail")} error={errors.thumbnail} />
      </Section>
    </>
  );
}

function BriefStep({ draft, set, errors }: StepProps) {
  const required = requiredFields(draft);
  return (
    <>
      <Section>
        <FormField label="Brief" htmlFor={id("brief")} hint={`${draft.brief.length}/${BRIEF_MAX}`} error={errors.brief}>
          <Textarea
            id={id("brief")}
            rows={5}
            maxLength={BRIEF_MAX}
            placeholder={BRIEF_EXAMPLE[draft.types[0] ?? "clipping"]}
            value={draft.brief}
            onChange={(e) => set("brief")(e.target.value)}
            className={textareaClass}
            {...invalid(errors, "brief")}
          />
        </FormField>

        {/* The field each picked type needs (wizard plan, decision 3). */}
        {required.includes("sourceLinks") && (
          <FormField label="Your videos" htmlFor={id("sourceLinks")} error={errors.sourceLinks}>
            <LinkList id={id("sourceLinks")} value={draft.sourceLinks} onChange={set("sourceLinks")} placeholder="https://drive.google.com/…" invalid={invalid(errors, "sourceLinks")} />
          </FormField>
        )}
        {required.includes("productInfo") && (
          <FormField label="What to show" htmlFor={id("productInfo")} error={errors.productInfo}>
            <Textarea
              id={id("productInfo")}
              rows={3}
              placeholder="The app's home screen and the 'Send money' button. Mention the 0% fee."
              value={draft.productInfo}
              onChange={(e) => set("productInfo")(e.target.value)}
              className={textareaClass}
              {...invalid(errors, "productInfo")}
            />
          </FormField>
        )}
        {required.includes("soundUrl") && (
          <FormField label="TikTok sound" htmlFor={id("soundUrl")} error={errors.soundUrl}>
            <Input
              id={id("soundUrl")}
              inputMode="url"
              placeholder="https://www.tiktok.com/music/…"
              value={draft.soundUrl}
              onChange={(e) => set("soundUrl")(e.target.value)}
              className={fieldClass}
              {...invalid(errors, "soundUrl")}
            />
            <SoundCheck url={draft.soundUrl} />
          </FormField>
        )}
        {required.includes("logoUrl") && (
          <FormField label="Your logo" htmlFor={id("logoUrl")} help="A Drive or Dropbox link to the file." error={errors.logoUrl}>
            <Input
              id={id("logoUrl")}
              inputMode="url"
              placeholder="https://drive.google.com/…"
              value={draft.logoUrl}
              onChange={(e) => set("logoUrl")(e.target.value)}
              className={fieldClass}
              {...invalid(errors, "logoUrl")}
            />
          </FormField>
        )}
      </Section>

      <Section title="Rules">
        <FormField
          label="One per line"
          htmlFor={id("rules")}
          hint={`${lines(draft.rules).length}/${RULES_MAX}`}
          error={errors.rules}
          help="You check these when you review."
        >
          <Textarea
            id={id("rules")}
            rows={4}
            placeholder={"Captions on every clip\nHook in the first second\nNo other brand's footage"}
            value={draft.rules}
            onChange={(e) => set("rules")(e.target.value)}
            className={textareaClass}
            {...invalid(errors, "rules")}
          />
        </FormField>
        <CaptionTags value={draft.tags} onChange={set("tags")} error={errors.tags} />
        {!required.includes("soundUrl") && (
          <FormField label="TikTok sound" htmlFor={id("soundUrl")} hint="Optional" error={errors.soundUrl}>
            <Input
              id={id("soundUrl")}
              inputMode="url"
              placeholder="https://www.tiktok.com/music/…"
              value={draft.soundUrl}
              onChange={(e) => set("soundUrl")(e.target.value)}
              className={fieldClass}
              {...invalid(errors, "soundUrl")}
            />
            <SoundCheck url={draft.soundUrl} />
          </FormField>
        )}
        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-inner bg-muted px-4 py-3 text-body">
          Ask creators to add a link in bio
          <Switch checked={draft.linkInBio} onCheckedChange={set("linkInBio")} aria-label="Ask creators to add a link in bio" />
        </label>
      </Section>

      <Section title="Reference links">
        <FormField label="Docs, drives, examples" htmlFor={id("referenceLinks")} error={errors.referenceLinks}>
          <LinkList id={id("referenceLinks")} value={draft.referenceLinks} onChange={set("referenceLinks")} placeholder="https://notion.so/…" invalid={invalid(errors, "referenceLinks")} />
        </FormField>
      </Section>
    </>
  );
}

// @handles and #hashtags creators put in the caption: chips in one box (Dice UI tags input).
// Enter, space or comma adds one; a bare word becomes a #hashtag; pasting a list adds them all.
function CaptionTags({ value, onChange, error }: { value: string[]; onChange: (tags: string[]) => void; error?: string }) {
  const [rejected, setRejected] = useState<string | null>(null);
  const message = error ?? (rejected ? `"${rejected}" isn't a tag. Use letters and numbers, like #yourbrand.` : undefined);
  const commit = (next: string[]) => {
    setRejected(null);
    onChange([...new Set(next.map(normalizeTag).filter(Boolean))]);
  };
  return (
    <FormField label="Tags in the caption" htmlFor={id("tags")} hint={`Optional · ${value.length}/${MAX_TAGS}`} error={message}>
      <TagsInput
        value={value}
        onValueChange={commit}
        onValidate={(t) => isTag(normalizeTag(t))}
        onInvalid={(t) => setRejected(t)}
        max={MAX_TAGS}
        addOnPaste
        delimiter=" "
        blurBehavior="add"
      >
        <TagsInputList aria-invalid={message ? true : undefined}>
          {value.map((t) => (
            <TagsInputItem key={t} value={t}>
              {t}
            </TagsInputItem>
          ))}
          <TagsInputInput
            id={id("tags")}
            autoCapitalize="none"
            placeholder={value.length === 0 ? "@yourbrand #yourcampaign" : value.length < MAX_TAGS ? "Add a tag" : ""}
            onKeyDown={(e) => {
              // Space and comma finish a tag too (tags can't contain them).
              if (e.key === " " || e.key === ",") {
                const input = e.currentTarget;
                if (input.value.trim() !== "") {
                  e.preventDefault();
                  input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
                }
              }
            }}
          />
        </TagsInputList>
      </TagsInput>
    </FormField>
  );
}

function MoneyInput({ field, draft, set, errors, placeholder }: StepProps & { field: keyof CampaignDraft; placeholder?: string }) {
  const locked = draft.moneyLocked;
  return (
    <div className="relative">
      <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-body text-muted-foreground">$</span>
      <Input
        id={id(field)}
        inputMode="decimal"
        autoComplete="off"
        placeholder={placeholder}
        value={String(draft[field])}
        onChange={(e) => set(field)(e.target.value as never)}
        disabled={locked}
        className={cn(fieldClass, "pl-7 tabular-nums", locked && "pr-10")}
        {...invalid(errors, field)}
      />
      {locked && <LockMark />}
    </div>
  );
}

// Money terms lock once a campaign is live (PRODUCT.md 2026-12-03): an icon, no explanation text.
function LockMark() {
  return (
    <span role="img" aria-label="Locked after launch" title="Locked after launch" className="absolute top-1/2 right-3.5 -translate-y-1/2 text-muted-foreground">
      <Lock className="size-4" />
    </span>
  );
}

function EarnStep({ draft, set, errors, today }: StepProps & { today: string }) {
  const [creatorCap, setCreatorCap] = useState(draft.maxPerCreator.trim() !== "");
  const t = draftTerms(draft);
  const rate = t.rateCents ?? 0;
  const minViews = t.minPayoutCents === null || rate === 0 ? null : viewsFor(t.minPayoutCents, rate);
  const capViews = t.maxPerClipCents === null || rate === 0 ? null : viewsFor(t.maxPerClipCents, rate);

  return (
    <>
      <Section>
        {/* Rate, Min payout, Max payout: every money field in dollars (PRODUCT.md 2026-12-03). */}
        <div className="grid gap-4 @2xl/wizard:grid-cols-3">
          <FormField
            label="Rate per 1,000 views"
            htmlFor={id("rate")}
            error={errors.rate}
            help={t.rateCents !== null && (
              <>
                Creators get <span className="font-semibold text-success">{formatRate(takeHomeCents(t.rateCents), "short")}</span>
              </>
            )}
          >
            <MoneyInput field="rate" draft={draft} set={set} errors={errors} placeholder="1.50" />
          </FormField>
          <FormField
            label="Min payout"
            htmlFor={id("minPayout")}
            error={errors.minPayout}
            help={minViews === null ? "$1 to $20. Higher means fewer creators." : `About ${formatCompact(minViews)} views`}
          >
            <MoneyInput field="minPayout" draft={draft} set={set} errors={errors} placeholder="5" />
          </FormField>
          <FormField
            label="Max payout"
            htmlFor={id("maxPerClip")}
            error={errors.maxPerClip}
            help={capViews !== null ? `About ${formatCompact(capViews)} views` : "Most one clip earns."}
          >
            <MoneyInput field="maxPerClip" draft={draft} set={set} errors={errors} placeholder="100" />
          </FormField>
        </div>
        {creatorCap ? (
          <FormField
            label="Most one creator earns"
            info={
              <InfoTip label="Most one creator earns">
                A creator&apos;s cap across all their clips. Spreads the budget wider.
              </InfoTip>
            }
            htmlFor={id("maxPerCreator")} hint="Optional" error={errors.maxPerCreator}>
            <MoneyInput field="maxPerCreator" draft={draft} set={set} errors={errors} placeholder="500" />
          </FormField>
        ) : draft.moneyLocked ? null : (
          <button type="button" onClick={() => setCreatorCap(true)} className="tap-target flex w-fit items-center gap-1.5 text-small font-medium text-muted-foreground hover:text-foreground">
            <Plus className="size-3.5" />
            Limit what one creator can earn
          </button>
        )}
        <FormField
          label="Max posts per creator"
          htmlFor={id("maxPosts")} hint="Optional" error={errors.maxPosts}>
          <div className="relative">
            <Input
              id={id("maxPosts")}
              inputMode="numeric"
              autoComplete="off"
              placeholder="No limit"
              value={draft.maxPosts}
              onChange={(e) => set("maxPosts")(e.target.value)}
              disabled={draft.moneyLocked}
              className={cn(fieldClass, "pr-16 tabular-nums", draft.moneyLocked && "pr-20")}
              {...invalid(errors, "maxPosts")}
            />
            <span className={cn("pointer-events-none absolute top-1/2 -translate-y-1/2 text-body text-muted-foreground", draft.moneyLocked ? "right-10" : "right-3.5")}>posts</span>
            {draft.moneyLocked && <LockMark />}
          </div>
        </FormField>
      </Section>

      <Section>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Starts" htmlFor={id("startDate")} hint="Optional" error={errors.startDate} help="Empty: when it's funded.">
            <Input id={id("startDate")} type="date" min={today} value={draft.startDate} onChange={(e) => set("startDate")(e.target.value)} className={fieldClass} {...invalid(errors, "startDate")} />
          </FormField>
          <FormField label="Ends" htmlFor={id("endDate")} hint="Optional" error={errors.endDate} help="Empty: when the budget runs out.">
            <Input
              id={id("endDate")}
              type="date"
              min={draft.startDate || today}
              value={draft.endDate}
              onChange={(e) => set("endDate")(e.target.value)}
              className={fieldClass}
              {...invalid(errors, "endDate")}
            />
          </FormField>
        </div>
      </Section>
    </>
  );
}

const REQUIRED_LABEL = { sourceLinks: "Your videos", productInfo: "What to show", soundUrl: "TikTok sound", logoUrl: "Your logo" } as const;

function ReviewStep({ draft, brand, onEdit }: { draft: CampaignDraft; brand: Campaign["brand"]; onEdit: (s: DraftStep) => void }) {
  const t = draftTerms(draft);
  const links = filledLinks(draft.sourceLinks).length;
  const refs = filledLinks(draft.referenceLinks).length;
  const rows: { label: string; value: string; step: DraftStep }[] = [
    { label: "Creators make", value: [typesLabel(draft.types), draft.category].filter(Boolean).join(" · "), step: "basics" },
    { label: "Thumbnail", value: draft.thumbnail ? "Added" : "None, colours instead", step: "basics" },
    { label: "Brief", value: draft.brief.trim() || "—", step: "brief" },
    ...requiredFields(draft).map((f) => ({
      label: REQUIRED_LABEL[f],
      value: f === "sourceLinks" ? `${links} link${links === 1 ? "" : "s"}` : draft[f].trim() || "—",
      step: "brief" as const,
    })),
    { label: "Reference links", value: `${refs} link${refs === 1 ? "" : "s"}`, step: "brief" },
    { label: "Rules", value: [`${lines(draft.rules).length} rule${lines(draft.rules).length === 1 ? "" : "s"}`, draft.tags.length > 0 && draft.tags.join(" "), draft.linkInBio && "link in bio"].filter(Boolean).join(" · "), step: "brief" },
    {
      label: "Rate",
      value: [t.rateCents === null ? "—" : formatRate(t.rateCents), t.minPayoutCents !== null && t.minPayoutCents > 0 && `from ${formatUSD(t.minPayoutCents)}`, t.maxPerClipCents !== null && `up to ${formatUSD(t.maxPerClipCents)} a clip`, t.maxPosts !== null && `${t.maxPosts} post${t.maxPosts === 1 ? "" : "s"} each`]
        .filter(Boolean)
        .join(" · "),
      step: "earn",
    },
    { label: "Runs", value: `${draft.startDate || "From funding"} until ${draft.endDate || "the budget runs out"}`, step: "earn" },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 @3xl/wizard:grid-cols-[340px_minmax(0,1fr)] @3xl/wizard:gap-8">
      <div className="flex flex-col gap-2.5">
        <span className="text-small text-muted-foreground">How creators see it on Discover</span>
        {/* A picture of the card: inert, so it can't be opened from here. */}
        <div inert>
          <CampaignCard campaign={previewCampaign(draft, brand, new Date())} noBudget />
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <dl className="flex flex-col divide-y divide-hairline rounded-card bg-card px-4 sm:px-5">
          {rows.map((r) => (
            <div key={r.label} className="flex items-baseline justify-between gap-4 py-3.5 text-small">
              <dt className="shrink-0 text-muted-foreground">{r.label}</dt>
              <dd className="flex min-w-0 items-baseline gap-3">
                <span className="min-w-0 truncate text-right font-medium">{r.value}</span>
                <button type="button" onClick={() => onEdit(r.step)} aria-label={`Edit ${r.label.toLowerCase()}`} className="tap-target shrink-0 font-medium text-muted-foreground hover:text-foreground">
                  Edit
                </button>
              </dd>
            </div>
          ))}
        </dl>
        <p className="text-small text-muted-foreground">You choose the budget next, at Fund.</p>
      </div>
    </div>
  );
}

// What's set so far: "—" until each is filled. No money: the budget is chosen at Fund.
function Summary({ draft, className }: { draft: CampaignDraft; className?: string }) {
  const t = draftTerms(draft);
  const banner = draftBanner(draft);
  const rules = lines(draft.rules).length;
  const rows: [string, React.ReactNode][] = [
    [
      "Types",
      draft.types.length > 0 ? (
        <span className="flex flex-wrap justify-end gap-x-2.5 gap-y-1">
          {(["clipping", "ugc", "sound", "logo"] as const)
            .filter((t) => draft.types.includes(t))
            .map((t) => (
              <span key={t} className="flex items-center gap-1">
                <TypeIcon type={t} className="size-3.5" />
                {typesLabel([t])}
              </span>
            ))}
        </span>
      ) : null,
    ],
    [
      "Category",
      draft.category ? (
        <span className="flex items-center gap-1.5">
          <CategoryIcon category={draft.category} className="size-3.5" />
          {draft.category}
        </span>
      ) : null,
    ],
    ["Rules", rules > 0 ? String(rules) : null],
    ["Rate", t.rateCents !== null && t.rateCents > 0 ? `${formatRate(t.rateCents, "short")}` : null],
    ["Runs", draft.startDate || draft.endDate ? `${draft.startDate || "Funding"} to ${draft.endDate || "budget spent"}` : "Until the budget runs out"],
  ];
  return (
    // Like the campaign page's side card: the artwork full width inside the card, then the facts.
    <div className={cn("flex flex-col rounded-card bg-card p-1", className)}>
      <CampaignBanner banner={banner} className="rounded-thumb" />
      <p className={cn("px-4 pt-4 pb-3 text-body font-semibold text-balance", !draft.name.trim() && "text-muted-foreground")}>{draft.name.trim() || "Campaign summary"}</p>
      <dl className="mx-4 mb-2 flex flex-col divide-y divide-hairline border-t border-hairline">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-4 py-2.5 text-small">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className={cn("min-w-0 truncate text-right font-medium tabular-nums", value == null && "font-normal text-muted-foreground")}>{value ?? "—"}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function WizardSkeleton() {
  return (
    <div aria-busy className="flex min-h-svh flex-col">
      <div className="h-15 border-b border-hairline" />
      <div className="mx-auto flex w-full max-w-[620px] flex-col gap-5 px-4 pt-8">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-28 w-full rounded-card" />
        <Skeleton className="h-56 w-full rounded-card" />
      </div>
    </div>
  );
}

function MissingDraft() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-3 px-4 text-center">
      <h1 className="text-section font-semibold">That draft isn&apos;t on this device</h1>
      <p className="max-w-sm text-small text-muted-foreground">Drafts are kept on the device they were started on, for now.</p>
      <div className="flex gap-2.5 pt-2">
        <Button asChild variant="secondary">
          <Link href="/b/campaigns">Campaigns</Link>
        </Button>
        <Button asChild>
          <Link href="/b/campaigns/new">Start a new campaign</Link>
        </Button>
      </div>
    </div>
  );
}

// True while a phone's on-screen keyboard is up, so the fixed bar doesn't sit over it.
function useKeyboardOpen() {
  return useSyncExternalStore(
    (onChange) => {
      const vv = window.visualViewport;
      vv?.addEventListener("resize", onChange);
      document.addEventListener("focusin", onChange);
      document.addEventListener("focusout", onChange);
      return () => {
        vv?.removeEventListener("resize", onChange);
        document.removeEventListener("focusin", onChange);
        document.removeEventListener("focusout", onChange);
      };
    },
    // Open only while typing in a field: a zoomed-out page also shrinks the visual viewport,
    // and must not hide the action bar.
    () => {
      const vv = window.visualViewport;
      const typing = document.activeElement?.matches("input, textarea, [contenteditable]") ?? false;
      return !!vv && typing && vv.scale <= 1.01 && window.innerHeight - vv.height > 150;
    },
    () => false,
  );
}
