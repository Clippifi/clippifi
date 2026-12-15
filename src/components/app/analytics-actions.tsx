"use client";

import { useEffect, useState } from "react";
import { spanLabel } from "@/components/app/date-range-picker";
import { LoadingButton } from "@/components/app/loadable";
import { Check, Copy, Download } from "@/components/icons";
import { Button } from "@/components/ui/button";
import type { AnalyticsPageData } from "@/lib/analytics-data";
import { analyticsSummaryText } from "@/lib/analytics-export";

/** The CSV link for what's on screen: the server-checked filters, defaults left out. */
function exportHref(data: AnalyticsPageData): string {
  const f = data.filters;
  const q = new URLSearchParams();
  if (f.campaign !== "all") q.set("campaign", f.campaign);
  if (f.paid !== "paid") q.set("paid", f.paid);
  if (f.platforms?.length) q.set("platforms", f.platforms.join(","));
  if (f.range !== "30d") q.set("range", f.range);
  if (f.range === "custom" && f.from && f.to) {
    q.set("from", f.from);
    q.set("to", f.to);
  }
  const s = q.toString();
  return `/b/analytics/export${s ? `?${s}` : ""}`;
}

/** Older way to copy, for when the clipboard API is blocked (no permission, page not focused). */
function copyWithSelection(text: string): boolean {
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    area.remove();
  }
}

/** Two labels in one grid cell, so swapping "Copy summary" for "Copied" never changes the width. */
function Swap({ show, children }: { show: 0 | 1; children: [string, string] }) {
  return (
    <span className="inline-grid max-sm:sr-only">
      {children.map((label, i) => (
        <span key={label} aria-hidden={i !== show} className={i === show ? "[grid-area:1/1]" : "invisible [grid-area:1/1]"}>
          {label}
        </span>
      ))}
    </span>
  );
}

/** On phones the two buttons are round icons, so the title and its badge keep their room. */
const PHONE_ICON = "max-sm:aspect-square max-sm:px-0";

// Copy summary (one line for a chat or email) and Export (the clips as a CSV), both from the
// same numbers as the screen. Without data (the loading screen) they show as placeholders.
export function AnalyticsActions({ data }: { data?: AnalyticsPageData }) {
  const [copied, setCopied] = useState<"idle" | "done" | "failed">("idle");
  useEffect(() => {
    if (copied === "idle") return;
    const t = setTimeout(() => setCopied("idle"), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async () => {
    if (!data) return;
    const text = analyticsSummaryText(data, spanLabel(data.range.from, data.range.to));
    try {
      await navigator.clipboard.writeText(text);
      setCopied("done");
    } catch {
      setCopied(copyWithSelection(text) ? "done" : "failed");
    }
  };

  return (
    <div className="flex shrink-0 items-center gap-2">
      <LoadingButton>
        <Button variant="secondary" size="sm" onClick={copy} disabled={!data} aria-live="polite" title="Copy summary" className={PHONE_ICON}>
          {copied === "done" ? <Check /> : <Copy />}
          <Swap show={copied === "idle" ? 0 : 1}>{["Copy summary", copied === "failed" ? "Not copied" : "Copied"]}</Swap>
        </Button>
      </LoadingButton>
      <LoadingButton>
        {data ? (
          <Button size="sm" asChild className={PHONE_ICON}>
            <a href={exportHref(data)} download title="Export CSV">
              <Download />
              <span className="max-sm:sr-only">Export</span>
            </a>
          </Button>
        ) : (
          <Button size="sm" disabled className={PHONE_ICON}>
            <Download />
            <span className="max-sm:sr-only">Export</span>
          </Button>
        )}
      </LoadingButton>
    </div>
  );
}
