"use client";

import { useState } from "react";
import type { DateRange } from "react-day-picker";
import { Calendar as CalendarIcon, Check, ChevronDown } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useIsMobile } from "@/hooks/use-mobile";
import { type CompareMode, type RangePreset, resolveRange } from "@/lib/date-range";
import { cn } from "@/lib/utils";

// One date picker for the app (plan §6): presets beside a range calendar, and what to compare with.
// coss ui's presets calendar, with ndekoui's compare (each preset shows its dates; the earlier period
// is named under the picker). A popover on desktop, a bottom drawer on phones. Days are Lagos days
// written YYYY-MM-DD; the calendar works on plain local dates so nothing shifts.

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

const toDate = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const toDay = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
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

export function DateRangePicker({ value, today, firstDay, onChange }: { value: DateRangeValue; today: string; firstDay?: string; onChange: (next: DateRangeValue) => void }) {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const resolved = resolveRange(value.range, today, value);
  const [draft, setDraft] = useState<DateRange | undefined>(resolved.from ? { from: toDate(resolved.from), to: toDate(resolved.to) } : undefined);
  const [month, setMonth] = useState<Date>(toDate(resolved.to));

  const choosePreset = (p: Exclude<RangePreset, "custom">) => {
    const r = resolveRange(p, today);
    onChange({ ...value, range: p, from: null, to: null, compare: p === "all" ? "off" : value.compare === "off" && value.range === "all" ? "previous" : value.compare });
    setDraft(r.from ? { from: toDate(r.from), to: toDate(r.to) } : undefined);
    setOpen(false);
  };
  const applyCustom = () => {
    if (!draft?.from) return;
    const from = toDay(draft.from);
    const to = toDay(draft.to ?? draft.from);
    onChange({ ...value, range: "custom", from, to, compare: value.compare === "off" && value.range === "all" ? "previous" : value.compare });
    setOpen(false);
  };

  const body = (
    <div className="flex max-sm:flex-col">
      <div className="flex flex-col gap-0.5 p-2 max-sm:order-2 max-sm:border-t max-sm:border-hairline sm:w-44 sm:border-e sm:border-hairline">
        {PRESETS.map((p) => {
          const r = resolveRange(p, today);
          const active = value.range === p;
          return (
            <button
              key={p}
              type="button"
              onClick={() => choosePreset(p)}
              className={cn(
                "flex items-center justify-between gap-2 rounded-thumb px-2.5 py-1.5 text-left text-small transition-colors hover:bg-accent",
                active && "bg-accent font-medium",
              )}
            >
              <span className="flex flex-col">
                {PRESET_LABEL[p]}
                <span className="text-caption text-muted-foreground">{r.from ? spanLabel(r.from, r.to) : firstDay ? `Since ${shortDay(firstDay, true)}` : "Everything"}</span>
              </span>
              {active && <Check className="size-4 shrink-0" />}
            </button>
          );
        })}
      </div>
      <div className="flex flex-col gap-3 p-3">
        <Calendar
          mode="range"
          numberOfMonths={isMobile ? 1 : 2}
          month={month}
          onMonthChange={setMonth}
          selected={draft}
          onSelect={setDraft}
          disabled={[{ after: toDate(today) }, ...(firstDay ? [{ before: toDate(firstDay) }] : [])]}
          endMonth={toDate(today)}
        />
        <div className="flex items-center justify-between gap-3 border-t border-hairline pt-3">
          <div className="flex items-center gap-2 text-small text-muted-foreground">
            <span>Compare to</span>
            <Select value={value.range === "all" ? "off" : value.compare} disabled={value.range === "all"} onValueChange={(c) => onChange({ ...value, compare: c as CompareMode })}>
              <SelectTrigger size="sm" aria-label="Compare to" className="w-auto">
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
          </div>
          <Button size="sm" onClick={applyCustom} disabled={!draft?.from}>
            Apply dates
          </Button>
        </div>
      </div>
    </div>
  );

  const trigger = (
    <Button variant="outline" className="shrink-0" onClick={isMobile ? () => setOpen(true) : undefined}>
      <CalendarIcon />
      {rangeLabel(value, today)}
      <ChevronDown className="size-3.5 text-muted-foreground" />
    </Button>
  );

  if (isMobile) {
    return (
      <>
        {trigger}
        <Drawer open={open} onOpenChange={setOpen}>
          <DrawerContent>
            <DrawerHeader className="text-left">
              <DrawerTitle>Date range</DrawerTitle>
            </DrawerHeader>
            <div className="max-h-[75vh] overflow-y-auto">{body}</div>
          </DrawerContent>
        </Drawer>
      </>
    );
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        {body}
      </PopoverContent>
    </Popover>
  );
}
