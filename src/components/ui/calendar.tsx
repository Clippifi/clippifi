"use client";

import { DayPicker } from "react-day-picker";
import { ChevronLeft, ChevronRight, ChevronsUpDown } from "@/components/icons";
import { cn } from "@/lib/utils";

// A month grid for days and ranges: coss ui's calendar recipe (react-day-picker) in our tokens.
// Picked days are charcoal, the days between them a soft grey band; today carries a small dot.
// Cells are small boxes, so they use the thumb radius (DESIGN.md shape rule).

const navButton =
  "relative flex size-(--cell-size) items-center justify-center rounded-thumb text-foreground hover:bg-accent disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:pointer-events-none";

type CalendarProps = React.ComponentProps<typeof DayPicker>;

export function Calendar({ className, classNames, showOutsideDays = true, fixedWeeks = true, components, ...props }: CalendarProps) {
  return (
    <DayPicker
      data-slot="calendar"
      showOutsideDays={showOutsideDays}
      fixedWeeks={fixedWeeks}
      className={cn("w-fit [--cell-size:2.5rem] sm:[--cell-size:2.25rem]", className)}
      classNames={{
        months: "relative flex flex-col gap-4 sm:flex-row",
        month: "w-full",
        month_caption: "relative z-[2] mx-(--cell-size) mb-1 flex h-(--cell-size) items-center justify-center px-1",
        caption_label: "flex h-full items-center gap-2 text-small font-semibold",
        nav: "absolute top-0 z-[1] flex w-full justify-between",
        button_previous: navButton,
        button_next: navButton,
        weekday: "size-(--cell-size) p-0 text-caption font-medium text-muted-foreground",
        week_number: "size-(--cell-size) p-0 text-caption font-medium text-muted-foreground",
        day: "size-(--cell-size) py-px text-small",
        day_button: cn(
          "relative flex size-(--cell-size) items-center justify-center rounded-thumb text-foreground tabular-nums outline-none",
          "not-in-data-selected:hover:bg-accent focus-visible:z-[1] focus-visible:ring-2 focus-visible:ring-ring",
          "in-data-selected:bg-primary in-data-selected:text-primary-foreground",
          "in-[.range-middle]:rounded-none in-[.range-middle]:in-data-selected:bg-accent in-[.range-middle]:in-data-selected:text-foreground",
          "in-[.range-start:not(.range-end)]:rounded-e-none in-[.range-end:not(.range-start)]:rounded-s-none",
          "in-data-outside:text-muted-foreground in-data-disabled:pointer-events-none in-data-disabled:text-muted-foreground/60",
        ),
        range_start: "range-start",
        range_middle: "range-middle",
        range_end: "range-end",
        today:
          "*:after:pointer-events-none *:after:absolute *:after:bottom-1 *:after:start-1/2 *:after:size-[3px] *:after:-translate-x-1/2 *:after:rounded-full *:after:bg-primary [&[data-selected]:not(.range-middle)>*]:after:bg-primary-foreground",
        outside: "text-muted-foreground",
        hidden: "invisible",
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation, className: chevronClass }) =>
          orientation === "left" ? (
            <ChevronLeft className={chevronClass} aria-hidden />
          ) : orientation === "right" ? (
            <ChevronRight className={chevronClass} aria-hidden />
          ) : (
            <ChevronsUpDown className={chevronClass} aria-hidden />
          ),
        ...components,
      }}
      {...props}
    />
  );
}
