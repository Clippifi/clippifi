"use client";

import { useState } from "react";
import { RangeCalendar } from "@heroui/react";
import { type CalendarDate, parseDate } from "@internationalized/date";
import { Calendar as CalendarIcon, ChevronDown } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useIsMobile } from "@/hooks/use-mobile";
import { type CompareMode, type RangePreset, resolveRange } from "@/lib/date-range";
import { cn } from "@/lib/utils";

// One date picker for the app (plan §6): presets beside HeroUI's RangeCalendar (one month), and what
// to compare with. A compact popover on desktop; on phones a bottom drawer with the presets as a chip
// row above the calendar. Days are Lagos days written YYYY-MM-DD; CalendarDate has no time or zone,
// so nothing shifts.

export const PRESET_LABEL: Record<Exclude<RangePreset, "custom">, string> = {
  today: "Today",
  yesterday: "Yesterday",
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "90d": "Last 90 days",
  "this-month": "This month",
  "last-month": "Last month",
  all: "All time",
};
const PRESETS = Object.keys(PRESET_LABEL) as Exclude<RangePreset, "custom">[];
const COMPARE_LABEL: Record<CompareMode, string> = { previous: "Previous period", year: "Same period last year", off: "Don't compare" };

export type DateRangeValue = { range: RangePreset; from: string | null; to: string | null; compare: CompareMode };

type Draft = { start: CalendarDate; end: CalendarDate } | null;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "19 Sep" (no locale quirks such as "Sept"). */
export const dayMonth = (day: string) => `${Number(day.slice(8, 10))} ${MONTHS[Number(day.slice(5, 7)) - 1]}`;
export const shortDay = (day: string, withYear = false) => (withYear ? `${dayMonth(day)} ${day.slice(0, 4)}` : dayMonth(day));
export const spanLabel = (from: string, to: string) => (from === to ? shortDay(from, true) : `${shortDay(from, from.slice(0, 4) !== to.slice(0, 4))} – ${shortDay(to, true)}`);

/** What the trigger says: the preset's name, or the custom dates. */
export function rangeLabel(v: DateRangeValue, today: string) {
  if (v.range !== "custom") return PRESET_LABEL[v.range];
  const r = resolveRange("custom", today, v);
  return r.from ? spanLabel(r.from, r.to) : "All time";
}

export function DateRangePicker({
  value,
  today,
  firstDay,
  onChange,
  compare = true,
  compact = false,
  open: openProp,
  onOpenChange,
}: {
  value: DateRangeValue;
  today: string;
  firstDay?: string;
  onChange: (next: DateRangeValue) => void;
  /** Show "Compare to" (Analytics). Lists like Billing and Submissions have nothing to compare. */
  compare?: boolean;
  /** A round calendar icon instead of the labelled button, for crowded phone toolbars. */
  compact?: boolean;
  /** No button of its own: something else (a menu item) opens it through `open`. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const isMobile = useIsMobile();
  const [ownOpen, setOwnOpen] = useState(false);
  const controlled = openProp !== undefined;
  const open = controlled ? openProp : ownOpen;
  const setOpen = (next: boolean) => (controlled ? onOpenChange?.(next) : setOwnOpen(next));
  const resolved = resolveRange(value.range, today, value);
  const [draft, setDraft] = useState<Draft>(resolved.from ? { start: parseDate(resolved.from), end: parseDate(resolved.to) } : null);
  const [focused, setFocused] = useState<CalendarDate>(parseDate(resolved.to));

  const choosePreset = (p: Exclude<RangePreset, "custom">) => {
    const r = resolveRange(p, today);
    onChange({ ...value, range: p, from: null, to: null, compare: p === "all" ? "off" : value.compare === "off" && value.range === "all" ? "previous" : value.compare });
    setDraft(r.from ? { start: parseDate(r.from), end: parseDate(r.to) } : null);
    if (r.to) setFocused(parseDate(r.to));
    setOpen(false);
  };
  const applyCustom = () => {
    if (!draft) return;
    onChange({ ...value, range: "custom", from: draft.start.toString(), to: draft.end.toString(), compare: value.compare === "off" && value.range === "all" ? "previous" : value.compare });
    setOpen(false);
  };
  const presetDates = (p: Exclude<RangePreset, "custom">) => {
    const r = resolveRange(p, today);
    return r.from ? spanLabel(r.from, r.to) : firstDay ? `Since ${shortDay(firstDay, true)}` : "Everything";
  };

  const presets = isMobile ? (
    <div className="flex gap-2 overflow-x-auto px-4 pb-3 [scrollbar-width:none]">
      {PRESETS.map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => choosePreset(p)}
          aria-pressed={value.range === p}
          className={cn(
            "h-8 shrink-0 rounded-3xl px-3 text-sm font-medium whitespace-nowrap transition-colors",
            value.range === p ? "bg-accent text-accent-foreground" : "bg-default text-foreground hover:bg-default-hover",
          )}
        >
          {PRESET_LABEL[p]}
        </button>
      ))}
    </div>
  ) : (
    <div className="flex w-40 shrink-0 flex-col gap-0.5 border-e border-separator p-2">
      {PRESETS.map((p) => {
        const active = value.range === p;
        return (
          <button
            key={p}
            type="button"
            onClick={() => choosePreset(p)}
            title={presetDates(p)}
            aria-pressed={active}
            className={cn(
              "flex min-h-9 w-full items-center rounded-xl px-3 text-left text-sm whitespace-nowrap transition-colors hover:bg-default",
              active && "bg-default font-medium",
            )}
          >
            {PRESET_LABEL[p]}
          </button>
        );
      })}
    </div>
  );

  const calendar = (
    <div className={cn("flex flex-col gap-3", isMobile ? "px-4 pb-4" : "p-3")}>
      <RangeCalendar
        aria-label="Date range"
        value={draft}
        onChange={(v) => setDraft(v ? { start: v.start as CalendarDate, end: v.end as CalendarDate } : null)}
        focusedValue={focused}
        onFocusChange={(d) => setFocused(d as CalendarDate)}
        maxValue={parseDate(today)}
        minValue={firstDay ? parseDate(firstDay) : undefined}
        className={cn(isMobile && "mx-auto w-full max-w-80")}
      >
        <RangeCalendar.Header>
          <RangeCalendar.Heading />
          <RangeCalendar.NavButton slot="previous" />
          <RangeCalendar.NavButton slot="next" />
        </RangeCalendar.Header>
        <RangeCalendar.Grid>
          <RangeCalendar.GridHeader>{(day) => <RangeCalendar.HeaderCell>{day}</RangeCalendar.HeaderCell>}</RangeCalendar.GridHeader>
          <RangeCalendar.GridBody>{(date) => <RangeCalendar.Cell date={date} />}</RangeCalendar.GridBody>
        </RangeCalendar.Grid>
      </RangeCalendar>
      <div className={cn("flex items-center gap-3 border-t border-separator pt-3", compare ? "justify-between" : "justify-end")}>
        {compare && (
        <Select value={value.range === "all" ? "off" : value.compare} disabled={value.range === "all"} onValueChange={(c) => onChange({ ...value, compare: c as CompareMode })}>
          <SelectTrigger size="sm" aria-label="Compare to" className="w-auto">
            <span className="text-muted">vs</span>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(COMPARE_LABEL) as CompareMode[]).map((c) => (
              <SelectItem key={c} value={c}>
                {COMPARE_LABEL[c]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        )}
        <Button size="sm" onClick={applyCustom} disabled={!draft}>
          Apply
        </Button>
      </div>
    </div>
  );

  const trigger = compact ? (
    <Button variant="secondary" size="icon" className="shrink-0" aria-label={`Dates: ${rangeLabel(value, today)}`} onClick={isMobile ? () => setOpen(true) : undefined}>
      <CalendarIcon />
    </Button>
  ) : (
    <Button variant="outline" className="shrink-0" onClick={isMobile ? () => setOpen(true) : undefined}>
      <CalendarIcon />
      {rangeLabel(value, today)}
      <ChevronDown className="size-3.5 text-muted" />
    </Button>
  );

  if (isMobile) {
    return (
      <>
        {!controlled && trigger}
        <Drawer open={open} onOpenChange={setOpen}>
          <DrawerContent>
            <DrawerHeader className="text-left">
              <DrawerTitle>Date range</DrawerTitle>
            </DrawerHeader>
            {presets}
            {calendar}
          </DrawerContent>
        </Drawer>
      </>
    );
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent align="start" className="w-auto flex-row gap-0 p-0">
        {presets}
        {calendar}
      </PopoverContent>
    </Popover>
  );
}
