"use client";

import type * as React from "react";
import * as TagsInputPrimitive from "@diceui/tags-input";
import { Close } from "@/components/icons";
import { cn } from "@/lib/utils";

// Dice UI's tags input (registry: diceui.com/r/tags-input), on our tokens: the field looks like
// our inputs (44px on phones, hairline border, inner radius), tags are small chips with ×.
// Keyboard: Enter adds, Backspace on an empty input selects the last tag, arrows move between tags.

function TagsInput({ className, ...props }: React.ComponentProps<typeof TagsInputPrimitive.Root>) {
  return <TagsInputPrimitive.Root data-slot="tags-input" className={cn("flex w-full flex-col gap-1.5", className)} {...props} />;
}

function TagsInputLabel({ className, ...props }: React.ComponentProps<typeof TagsInputPrimitive.Label>) {
  return <TagsInputPrimitive.Label data-slot="tags-input-label" className={cn("text-small font-semibold", className)} {...props} />;
}

function TagsInputList({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="tags-input-list"
      className={cn(
        "flex min-h-11 w-full flex-wrap items-center gap-1.5 rounded-inner border border-hairline bg-transparent px-2 py-1.5 text-body transition-shadow",
        "focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/50",
        "has-[[aria-invalid=true]]:border-destructive has-[[aria-invalid=true]]:ring-2 has-[[aria-invalid=true]]:ring-destructive/20",
        className,
      )}
      {...props}
    />
  );
}

function TagsInputInput({ className, ...props }: React.ComponentProps<typeof TagsInputPrimitive.Input>) {
  return (
    <TagsInputPrimitive.Input
      data-slot="tags-input-input"
      className={cn("h-8 min-w-24 flex-1 bg-transparent px-1.5 outline-hidden placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50", className)}
      {...props}
    />
  );
}

function TagsInputItem({ className, children, ...props }: React.ComponentProps<typeof TagsInputPrimitive.Item>) {
  return (
    <TagsInputPrimitive.Item
      data-slot="tags-input-item"
      className={cn(
        "inline-flex h-8 max-w-[calc(100%-8px)] items-center gap-1 rounded-full bg-muted pr-1 pl-3 text-small font-medium outline-hidden",
        "data-disabled:cursor-not-allowed data-disabled:opacity-50 data-highlighted:ring-2 data-highlighted:ring-ring/50",
        className,
      )}
      {...props}
    >
      <TagsInputPrimitive.ItemText className="truncate">{children}</TagsInputPrimitive.ItemText>
      <TagsInputPrimitive.ItemDelete className="relative flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors after:absolute after:-inset-1.5 hover:bg-foreground/10 hover:text-foreground">
        <Close className="size-3.5" />
      </TagsInputPrimitive.ItemDelete>
    </TagsInputPrimitive.Item>
  );
}

function TagsInputClear(props: React.ComponentProps<typeof TagsInputPrimitive.Clear>) {
  return <TagsInputPrimitive.Clear data-slot="tags-input-clear" {...props} />;
}

export { TagsInput, TagsInputClear, TagsInputInput, TagsInputItem, TagsInputLabel, TagsInputList };
