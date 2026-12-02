"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { parseAsString, useQueryState } from "nuqs";
import { toast } from "sonner";
import { RadioGroup, RadioGroupItem } from "@/components/animate-ui/components/radix/radio-group";
import { CampaignCard } from "@/components/app/campaign-card";
import { fieldClass, FormField, textareaClass } from "@/components/app/form-field";
import { Notice } from "@/components/app/notice";
import { InstagramIcon, TikTokIcon, YouTubeIcon } from "@/components/app/platform-icons";
import { ArrowLeft, ArrowRight, Check } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { brandCostCents, brandFeeCents, effectiveCpmCents } from "@/lib/brand-math";
import { BRIEF_MAX, BANNER_PRESETS, draftErrors, isEmptyDraft, latestDraft, parseDrafts, readDraftsRaw, storeDraft, type SavedDraft, draftTerms, DRAFT_STEPS, EMPTY_DRAFT, estimateViews, FIELD_STEP, lines, minPayoutCentsFor, NAME_MAX, previewCampaign, RULES_MAX, type CampaignDraft, type DraftErrors, type DraftStep } from "@/lib/campaign-draft";
import { takeHomeCents, viewsToCap } from "@/lib/campaign-math";
import { CORE_CATEGORIES } from "@/lib/categories";
import { formatCompact, formatCount, formatRate, formatUSD } from "@/lib/format";
import type { Campaign, CampaignType } from "@/lib/sample-data";
import { cn } from "@/lib/utils";

const TYPES: { value: CampaignType; label: string; description: string }[] = [
  { value: "clipping", label: "Clipping", description: "Creators cut short moments from your videos or podcast." },
  { value: "ugc", label: "UGC", description: "Creators film their own videos about your product." },
  { value: "sound", label: "Sound", description: "Creators use your song or sound in their videos." },
  { value: "logo", label: "Logo", description: "Creators show your logo or name in their videos." },
];
const TYPE_LABEL = Object.fromEntries(TYPES.map((t) => [t.value, t.label])) as Record<CampaignType, string>;
const BUDGET_PICKS = [200, 500, 1000, 2500];

const id = (key: keyof CampaignDraft) => `cw-${key}`;

// The campaign wizard (D4.2): brief → rules → pay and budget → preview. TikTok only in v1.
// The summary beside it shows, from the first step, what the budget buys and what it costs.
// The draft is kept on this device under its own id (?draft=) until the engine stores drafts
// (E2). "New campaign" (no id) always starts empty; Back from checkout returns to the same id.
const noSubscribe = () => () => {};

export function CampaignWizard(props: { brand: Campaign["brand"]; today: string }) {
  const [draftId, setDraftId] = useQueryState("draft", parseAsString);
  // undefined while rendering on the server: wait for the saved drafts before drawing the form.
  const raw = useSyncExternalStore(noSubscribe, readDraftsRaw, () => undefined);
  // A fresh visit gets a new draft id in the address, so Back from checkout finds it again.
  useEffect(() => {
    if (!draftId) void setDraftId(crypto.randomUUID(), { history: "replace" });
  }, [draftId, setDraftId]);
  if (raw === undefined || !draftId) return null;
  const all = parseDrafts(raw);
  return <Wizard key={draftId} {...props} draftId={draftId} saved={all[draftId] ?? null} other={latestDraft(all, draftId)} />;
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
  const [index, setIndex] = useState(() => Math.min(Math.max(saved?.step ?? 0, 0), DRAFT_STEPS.length - 1));
  const [attempted, setAttempted] = useState<Set<DraftStep>>(new Set());
  const step = DRAFT_STEPS[index].id;
  const errors = draftErrors(draft, step, today);
  const shown: DraftErrors = attempted.has(step) ? errors : {};
  const set =
    <K extends keyof CampaignDraft>(key: K) =>
    (value: CampaignDraft[K]) =>
      setDraft((d) => ({ ...d, [key]: value }));

  // Save as the brand types; an untouched (or started-over) draft isn't kept.
  useEffect(() => {
    storeDraft(draftId, isEmptyDraft(draft) ? null : { draft, step: index, updatedAt: new Date().toISOString() });
  }, [draftId, draft, index]);

  function startOver() {
    setDraft(EMPTY_DRAFT);
    setAttempted(new Set());
    go(0);
  }

  function go(to: number) {
    setIndex(to);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function next() {
    const keys = Object.keys(errors) as (keyof CampaignDraft)[];
    if (keys.length > 0) {
      setAttempted((a) => new Set(a).add(step));
      document.getElementById(id(keys[0]))?.focus();
      return;
    }
    go(index + 1);
  }

  function saveDraft() {
    // SAMPLE: drafts are kept by the engine (E2); for now this only confirms.
    toast("Drafts aren't stored in this sample", { description: "In the live product, it waits under Campaigns, in To launch." });
    router.push("/b/campaigns");
  }

  function fund() {
    if (Object.keys(errors).length > 0) {
      setAttempted((a) => new Set(a).add("preview"));
      return;
    }
    storeDraft(draftId, { draft, step: index, updatedAt: new Date().toISOString() });
    router.push(`/b/campaigns/new/fund?draft=${encodeURIComponent(draftId)}`);
  }

  return (
    <div className="@container/wizard flex flex-col gap-6">
      <div className="flex flex-col gap-2 pt-2">
        <Link
          href="/b/campaigns"
          className="tap-target flex w-fit items-center gap-1 text-small font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Campaigns
        </Link>
        <div className="flex items-baseline justify-between gap-4">
          <h1 className="text-page font-bold tracking-[-0.025em]">New campaign</h1>
          {!isEmptyDraft(draft) && (
            <button type="button" onClick={startOver} className="tap-target text-small font-medium text-muted-foreground transition-colors hover:text-foreground">
              Start over
            </button>
          )}
        </div>
      </div>

      {/* A new campaign starts empty; an unfinished one is offered, never loaded by surprise. */}
      {isEmptyDraft(draft) && other && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-inner bg-muted px-4 py-3 text-small">
          <span className="min-w-0">
            You have an unfinished campaign: <span className="font-semibold">{other.saved.draft.name.trim() || "Untitled"}</span>
          </span>
          <Link href={`/b/campaigns/new?draft=${encodeURIComponent(other.id)}`} className="tap-target font-semibold underline-offset-4 hover:underline">
            Continue it
          </Link>
        </div>
      )}
      <Stepper index={index} onJump={go} />

      {/* Phones: step, then the money summary (once there's money to show), then the buttons.
          Wide screens: the summary is a sticky column beside the step and its buttons. */}
      <div className="grid items-start gap-x-6 gap-y-4 @4xl/wizard:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          {step === "brief" && <BriefStep draft={draft} set={set} errors={shown} />}
          {step === "rules" && <RulesStep draft={draft} set={set} errors={shown} />}
          {step === "terms" && <TermsStep draft={draft} set={set} errors={shown} today={today} />}
          {step === "preview" && (
            <PreviewStep draft={draft} brand={brand} errors={attempted.has("preview") ? errors : {}} onEdit={(s) => go(DRAFT_STEPS.findIndex((x) => x.id === s))} />
          )}
        </div>

        <Summary
          draft={draft}
          className={cn("@4xl/wizard:sticky @4xl/wizard:top-8 @4xl/wizard:col-start-2 @4xl/wizard:row-span-2 @4xl/wizard:row-start-1", (step === "brief" || step === "rules") && "max-@4xl/wizard:hidden")}
        />

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between @4xl/wizard:col-start-1">
          {index > 0 ? (
            <Button variant="secondary" onClick={() => go(index - 1)}>
              <ArrowLeft />
              Back
            </Button>
          ) : (
            <span className="hidden sm:block" />
          )}
          {step === "preview" ? (
            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              <Button variant="secondary" onClick={saveDraft}>
                Save as draft
              </Button>
              {/* Funding is a core money action: brand yellow (DESIGN.md → Buttons). */}
              <Button variant="brand" onClick={fund}>
                Fund campaign
                <ArrowRight />
              </Button>
            </div>
          ) : (
            <Button onClick={next}>
              Continue
              <ArrowRight />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function Stepper({ index, onJump }: { index: number; onJump: (i: number) => void }) {
  return (
    <ol aria-label={`Step ${index + 1} of ${DRAFT_STEPS.length}`} className="grid grid-cols-4 gap-2">
      {DRAFT_STEPS.map((s, i) => {
        const done = i < index;
        const current = i === index;
        return (
          <li key={s.id} aria-current={current ? "step" : undefined}>
            <button
              type="button"
              disabled={!done}
              onClick={() => onJump(i)}
              className="flex w-full flex-col gap-2 text-left disabled:cursor-default"
            >
              <span className={cn("h-1 w-full rounded-full", done || current ? "bg-brand-500" : "bg-muted")} />
              <span
                className={cn(
                  "flex items-center gap-1 text-fine font-medium sm:text-caption",
                  current ? "text-foreground" : "text-muted-foreground",
                  done && "hover:text-foreground",
                )}
              >
                {done && <Check className="size-3.5 shrink-0" />}
                <span className={cn(!current && "max-sm:sr-only")}>{s.label}</span>
              </span>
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

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-card bg-card p-4 sm:p-5">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-subhead leading-6 font-semibold tracking-[-0.01em]">{title}</h2>
        {description && <p className="text-caption text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}

const invalid = (errors: DraftErrors, key: keyof CampaignDraft) =>
  errors[key] ? { "aria-invalid": true, "aria-describedby": `${id(key)}-error` } : {};

function BriefStep({ draft, set, errors }: StepProps) {
  return (
    <>
      <Section title="The basics" description="Creators see these on Discover.">
        <FormField label="Campaign name" htmlFor={id("name")} hint={`${draft.name.length}/${NAME_MAX}`} error={errors.name}>
          <Input
            id={id("name")}
            maxLength={NAME_MAX}
            placeholder="Clip the Founders Podcast, season 5"
            value={draft.name}
            onChange={(e) => set("name")(e.target.value)}
            className={fieldClass}
            {...invalid(errors, "name")}
          />
        </FormField>
        <FormField label="What creators make">
          <RadioGroup value={draft.type} onValueChange={(v) => set("type")(v as CampaignType)} aria-label="Campaign type" className="grid-cols-1 gap-2 sm:grid-cols-2">
            {TYPES.map((t) => (
              <label
                key={t.value}
                className="flex cursor-pointer items-start gap-3 rounded-inner bg-muted/50 p-3.5 transition-colors has-data-[state=checked]:bg-brand/25"
              >
                <RadioGroupItem value={t.value} className="mt-0.5" />
                <span className="min-w-0">
                  <span className="block text-body font-semibold">{t.label}</span>
                  <span className="block text-caption text-muted-foreground">{t.description}</span>
                </span>
              </label>
            ))}
          </RadioGroup>
        </FormField>
        <FormField label="Category" htmlFor={id("category")} error={errors.category}>
          <Select value={draft.category} onValueChange={set("category")}>
            <SelectTrigger id={id("category")} aria-label="Category" className={`${fieldClass} data-[size=default]:h-11`} {...invalid(errors, "category")}>
              <SelectValue placeholder="Choose a category" />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {CORE_CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      </Section>

      <Section title="The brief" description="What a great clip looks like. Creators read this before they join.">
        <FormField label="Brief" htmlFor={id("brief")} hint={`${draft.brief.length}/${BRIEF_MAX}`} error={errors.brief}>
          <Textarea
            id={id("brief")}
            rows={5}
            maxLength={BRIEF_MAX}
            placeholder="Cut the sharpest 30 to 60 second moments. Hook in the first second, captions on, end on the punchline."
            value={draft.brief}
            onChange={(e) => set("brief")(e.target.value)}
            className={textareaClass}
            {...invalid(errors, "brief")}
          />
        </FormField>
        <FormField
          label="Where creators get your content"
          htmlFor={id("sourceLinks")}
          hint="Optional"
          help="Drive, Dropbox or YouTube links, one per line. Creators see them after they join."
          error={errors.sourceLinks}
        >
          <Textarea
            id={id("sourceLinks")}
            rows={2}
            placeholder="https://drive.google.com/…"
            value={draft.sourceLinks}
            onChange={(e) => set("sourceLinks")(e.target.value)}
            className={textareaClass}
            {...invalid(errors, "sourceLinks")}
          />
        </FormField>
      </Section>

      <Section title="Banner" description="Pick a colour for now. Uploading your own image comes with the live product.">
        <RadioGroup value={String(draft.banner)} onValueChange={(v) => set("banner")(Number(v))} aria-label="Banner colour" className="flex flex-wrap gap-3">
          {BANNER_PRESETS.map((b, i) => (
            <label key={i} className="group relative cursor-pointer">
              <RadioGroupItem value={String(i)} aria-label={`Colour ${i + 1}`} className="peer sr-only" />
              <span
                className="block h-12 w-20 rounded-thumb ring-offset-2 ring-offset-card transition-shadow peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50 peer-data-[state=checked]:ring-2 peer-data-[state=checked]:ring-foreground"
                style={{ backgroundImage: `linear-gradient(135deg, ${b.from}, ${b.to})` }}
              />
            </label>
          ))}
        </RadioGroup>
      </Section>
    </>
  );
}

function RulesStep({ draft, set, errors }: StepProps) {
  return (
    <>
      <Section title="Rules" description="One per line. Creators see them after they join, and you check them when you review each clip.">
        <FormField label="Rules" htmlFor={id("rules")} hint={`${lines(draft.rules).length}/${RULES_MAX}`} error={errors.rules}>
          <Textarea
            id={id("rules")}
            rows={5}
            placeholder={"Captions on every clip\nHook in the first second\nNo other brand's footage"}
            value={draft.rules}
            onChange={(e) => set("rules")(e.target.value)}
            className={textareaClass}
            {...invalid(errors, "rules")}
          />
        </FormField>
      </Section>

      <Section title="Must include" description="Optional. Leave these empty if any caption or sound is fine.">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Tag in the caption" htmlFor={id("tag")} error={errors.tag}>
            <Input
              id={id("tag")}
              placeholder="@yourbrand"
              autoCapitalize="none"
              value={draft.tag}
              onChange={(e) => set("tag")(e.target.value)}
              className={fieldClass}
              {...invalid(errors, "tag")}
            />
          </FormField>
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
          </FormField>
        </div>
      </Section>

      <Section title="Reference material" description="Optional. Brand guidelines, logos and example clips.">
        <FormField label="Links" htmlFor={id("referenceLinks")} help="Drive, Dropbox or Notion links, one per line." error={errors.referenceLinks}>
          <Textarea
            id={id("referenceLinks")}
            rows={2}
            placeholder="https://notion.so/…"
            value={draft.referenceLinks}
            onChange={(e) => set("referenceLinks")(e.target.value)}
            className={textareaClass}
            {...invalid(errors, "referenceLinks")}
          />
        </FormField>
      </Section>
    </>
  );
}

function MoneyInput({ field, draft, set, errors, placeholder }: StepProps & { field: keyof CampaignDraft; placeholder?: string }) {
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
        className={cn(fieldClass, "pl-7 tabular-nums")}
        {...invalid(errors, field)}
      />
    </div>
  );
}

function TermsStep({ draft, set, errors, today }: StepProps & { today: string }) {
  const t = draftTerms(draft);
  const rate = t.rateCents ?? 0;
  const atMinimum = t.minViews === null ? null : minPayoutCentsFor(rate, t.minViews);
  const capViews =
    t.maxPerClipCents === null || rate === 0 ? null : viewsToCap({ rateCents: rate, minPayoutCents: atMinimum ?? 0, maxPerClipCents: t.maxPerClipCents });

  return (
    <>
      <Section title="Where it runs">
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex h-9 items-center gap-2 rounded-full bg-foreground px-3.5 text-small font-semibold text-background">
            <TikTokIcon className="size-4" />
            TikTok
            <Check className="size-3.5" />
          </span>
          {[
            { name: "Instagram", Icon: InstagramIcon },
            { name: "YouTube", Icon: YouTubeIcon },
          ].map(({ name, Icon }) => (
            <span key={name} className="inline-flex h-9 items-center gap-2 rounded-full bg-muted px-3.5 text-small text-muted-foreground">
              <Icon className="size-4 opacity-60" />
              {name}
              <span className="text-fine">Coming soon</span>
            </span>
          ))}
        </div>
        <p className="text-caption text-muted-foreground">We track and pay for TikTok views only, for now.</p>
      </Section>

      <Section title="What creators earn" description="What you pay per 1,000 verified views. Our 10% comes off what creators see.">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Rate per 1,000 views"
            htmlFor={id("rate")}
            error={errors.rate}
            help={t.rateCents !== null && `Creators see ${formatRate(takeHomeCents(t.rateCents), "short")} after our 10%.`}
          >
            <MoneyInput field="rate" draft={draft} set={set} errors={errors} placeholder="1.50" />
          </FormField>
          <FormField
            label="Minimum views"
            htmlFor={id("minViews")}
            error={errors.minViews}
            help={atMinimum !== null && rate > 0 ? `A clip starts earning past this, with ${formatUSD(atMinimum)} at that point.` : "A clip starts earning past this."}
          >
            <Input
              id={id("minViews")}
              inputMode="numeric"
              autoComplete="off"
              value={draft.minViews}
              onChange={(e) => set("minViews")(e.target.value)}
              className={cn(fieldClass, "tabular-nums")}
              {...invalid(errors, "minViews")}
            />
          </FormField>
          <FormField
            label="Most one clip can earn"
            htmlFor={id("maxPerClip")}
            error={errors.maxPerClip}
            help={capViews !== null ? `That's about ${formatCompact(capViews)} views. Views after it are free.` : "Views after it are free."}
          >
            <MoneyInput field="maxPerClip" draft={draft} set={set} errors={errors} placeholder="100" />
          </FormField>
          <FormField label="Most one creator can earn" htmlFor={id("maxPerCreator")} hint="Optional" error={errors.maxPerCreator} help="Spreads the budget across more creators.">
            <MoneyInput field="maxPerCreator" draft={draft} set={set} errors={errors} placeholder="No limit" />
          </FormField>
        </div>
      </Section>

      <Section title="Budget and dates" description="Unused budget comes back to you when the campaign ends.">
        <FormField label="Budget" htmlFor={id("budget")} error={errors.budget} help="Minimum $200. Our 10% fee is added on top.">
          <MoneyInput field="budget" draft={draft} set={set} errors={errors} placeholder="1000" />
        </FormField>
        <div className="flex flex-wrap gap-2" aria-label="Quick budgets">
          {BUDGET_PICKS.map((dollars) => (
            <Button
              key={dollars}
              type="button"
              variant="secondary"
              size="sm"
              aria-pressed={t.budgetCents === dollars * 100}
              onClick={() => set("budget")(String(dollars))}
              className="aria-pressed:bg-foreground aria-pressed:text-background"
            >
              {formatUSD(dollars * 100).replace(".00", "")}
            </Button>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Starts" htmlFor={id("startDate")} hint="Optional" error={errors.startDate} help="Empty: as soon as it's funded.">
            <Input
              id={id("startDate")}
              type="date"
              min={today}
              value={draft.startDate}
              onChange={(e) => set("startDate")(e.target.value)}
              className={fieldClass}
              {...invalid(errors, "startDate")}
            />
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

function PreviewStep({ draft, brand, errors, onEdit }: { draft: CampaignDraft; brand: Campaign["brand"]; errors: DraftErrors; onEdit: (s: DraftStep) => void }) {
  const t = draftTerms(draft);
  const problems = Object.entries(errors) as [keyof CampaignDraft, string][];
  const dollars = (cents: number | null, empty = "—") => (cents === null ? empty : formatUSD(cents));
  const groups: { step: DraftStep; rows: [string, string][] }[] = [
    {
      step: "brief",
      rows: [
        ["Name", draft.name || "—"],
        ["Type", TYPE_LABEL[draft.type]],
        ["Category", draft.category || "—"],
      ],
    },
    {
      step: "rules",
      rows: [
        ["Rules", `${lines(draft.rules).length}`],
        ["Must include", [draft.tag, draft.soundUrl && "a TikTok sound"].filter(Boolean).join(", ") || "Nothing"],
        ["Reference links", `${lines(draft.referenceLinks).length}`],
      ],
    },
    {
      step: "terms",
      rows: [
        ["Rate", t.rateCents === null ? "—" : formatRate(t.rateCents)],
        ["Minimum views", t.minViews === null ? "—" : formatCount(t.minViews)],
        ["Most per clip", dollars(t.maxPerClipCents)],
        ["Most per creator", dollars(t.maxPerCreatorCents, "No limit")],
        ["Budget", dollars(t.budgetCents)],
        ["Runs", `${draft.startDate || "When funded"} to ${draft.endDate || "budget spent"}`],
      ],
    },
  ];

  return (
    <>
      {problems.length > 0 && (
        <Notice tone="danger" title={`Fix ${problems.length === 1 ? "one thing" : `${problems.length} things`} before funding`}>
          <ul className="mt-1 flex flex-col gap-1">
            {problems.map(([key, message]) => (
              <li key={key}>
                <button type="button" onClick={() => onEdit(FIELD_STEP[key])} className="text-left underline underline-offset-4">
                  {message}
                </button>
              </li>
            ))}
          </ul>
        </Notice>
      )}

      <Section title="How creators see it" description="Your campaign on Discover, with the rate creators take home.">
        {/* A picture of the card: inert, so it can't be opened from here. */}
        <div inert className="w-full max-w-[360px]">
          <CampaignCard campaign={previewCampaign(draft, brand, new Date())} />
        </div>
      </Section>

      <Section title="Check the details">
        <div className="flex flex-col divide-y divide-hairline">
          {groups.map((g) => (
            <div key={g.step} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
              <div className="flex items-center justify-between">
                <h3 className="text-small font-semibold">{DRAFT_STEPS.find((s) => s.id === g.step)?.label}</h3>
                <Button variant="ghost" size="sm" onClick={() => onEdit(g.step)} className="tap-target -mr-2">
                  Edit
                </Button>
              </div>
              <dl className="flex flex-col gap-1.5">
                {g.rows.map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 text-small">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="min-w-0 truncate text-right font-medium tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}

// What the budget buys and costs, live as the brand types. The estimate is the views the budget
// pays for when fully spent; views before a clip's minimum and after its cap are free on top.
function Summary({ draft, className }: { draft: CampaignDraft; className?: string }) {
  const t = draftTerms(draft);
  const ready = t.budgetCents !== null && t.rateCents !== null && t.rateCents > 0;
  const budget = t.budgetCents ?? 0;
  const views = ready ? estimateViews(budget, t.rateCents!) : 0;
  const cost = brandCostCents(budget);
  const cpm = ready ? effectiveCpmCents(cost, views) : null;
  const banner = BANNER_PRESETS[draft.banner] ?? BANNER_PRESETS[0];

  return (
    <aside aria-label="Summary" className={cn("flex flex-col gap-4 rounded-card bg-card p-4 sm:p-5", className)}>
      <div className="flex items-center gap-3">
        <span aria-hidden className="size-11 shrink-0 rounded-thumb" style={{ backgroundImage: `linear-gradient(135deg, ${banner.from}, ${banner.to})` }} />
        <span className="min-w-0">
          <span className="block truncate text-body font-semibold">{draft.name.trim() || "Your campaign"}</span>
          <span className="flex items-center gap-1 text-caption text-muted-foreground">
            <TikTokIcon className="size-3" />
            TikTok · {TYPE_LABEL[draft.type]}
          </span>
        </span>
      </div>

      <div className="flex flex-col gap-1 rounded-inner bg-brand/25 p-4">
        <span className="text-caption text-muted-foreground">Your budget pays for about</span>
        <span className="text-[28px] leading-8 font-bold tracking-[-0.02em] tabular-nums">{ready ? `${formatCompact(views)} views` : "—"}</span>
        <span className="text-caption text-muted-foreground">Verified TikTok views. Views before the minimum and after a clip&apos;s cap are free on top.</span>
      </div>

      <dl className="flex flex-col gap-2 text-small">
        <Row label="Budget" value={t.budgetCents === null ? "—" : formatUSD(budget)} />
        <Row label="Clippifi fee (10%)" value={t.budgetCents === null ? "—" : formatUSD(brandFeeCents(budget))} />
        <div className="h-px bg-hairline" />
        <Row label="You pay" value={t.budgetCents === null ? "—" : formatUSD(cost)} strong />
        <p className="text-caption text-muted-foreground">Payment processing, if any, is shown at checkout.</p>
        <Row label="Per 1,000 views, fee included" value={cpm === null ? "—" : formatUSD(cpm)} />
        <Row label="Creators see" value={t.rateCents === null ? "—" : formatRate(takeHomeCents(t.rateCents), "short")} />
      </dl>
    </aside>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className={strong ? "font-semibold" : "text-muted-foreground"}>{label}</dt>
      <dd className={cn("tabular-nums", strong ? "text-body font-bold" : "font-medium")}>{value}</dd>
    </div>
  );
}
