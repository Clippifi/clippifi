"use client";

import { useEffect, useState } from "react";

// TEMPORARY (2026-12-03): shows what this browser reports, to compare Chrome and Firefox on the
// same phone (why Chrome looks bigger). Remove once the cause is found.

type Reading = [label: string, value: string];

function read(): Reading[] {
  const root = getComputedStyle(document.documentElement);
  const probe = document.createElement("div");
  probe.style.cssText = "position:absolute;visibility:hidden;width:1rem;height:1in";
  document.body.appendChild(probe);
  const rem = probe.getBoundingClientRect().width;
  const inch = probe.getBoundingClientRect().height;
  probe.remove();
  const vv = window.visualViewport;
  const ua = navigator.userAgent;
  const browser = /Firefox\/(\d+)/.exec(ua)?.[0] ?? /Chrome\/(\d+)/.exec(ua)?.[0] ?? ua.slice(0, 40);
  return [
    ["Browser", browser],
    ["Page width (CSS px)", String(window.innerWidth)],
    ["Screen width (CSS px)", String(window.screen.width)],
    ["Device pixel ratio", String(Math.round(window.devicePixelRatio * 1000) / 1000)],
    ["Pinch zoom", vv ? String(Math.round(vv.scale * 100) / 100) : "n/a"],
    ["Base text size (1rem)", `${Math.round(rem * 100) / 100}px`],
    ["Root font-size", root.fontSize],
    ["1 inch in CSS px", String(Math.round(inch))],
    ["Text size adjust", root.getPropertyValue("-webkit-text-size-adjust") || root.getPropertyValue("text-size-adjust") || "auto"],
  ];
}

export default function ViewportCheckPage() {
  const [rows, setRows] = useState<Reading[] | null>(null);
  useEffect(() => {
    const update = () => setRows(read());
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-4">
      <h1 className="text-section font-semibold">Viewport check</h1>
      <p className="text-small text-muted-foreground">Open this in Chrome and in Firefox on the same phone, and screenshot both.</p>
      <dl className="flex flex-col divide-y divide-hairline rounded-card bg-card px-4">
        {(rows ?? []).map(([k, v]) => (
          <div key={k} className="flex items-baseline justify-between gap-4 py-3 text-body">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="text-right font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      {/* A fixed 200px bar: if it looks longer in one browser, that browser draws CSS pixels bigger. */}
      <div className="flex flex-col gap-1">
        <div className="h-3 w-[200px] rounded-full bg-brand" />
        <span className="text-caption text-muted-foreground">200px bar · 16px text sample</span>
        <span style={{ fontSize: "16px" }}>The quick brown fox (16px)</span>
      </div>
    </main>
  );
}
