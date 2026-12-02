"use client";

import { useCallback, useMemo, useState, useSyncExternalStore } from "react";

// State that survives leaving the page, Back and reload, kept in this browser tab
// (sessionStorage) or on this device (localStorage): half-filled forms and, until the engine stores them, sample actions.
// Page view state (tabs, filters, search) goes in the web address instead (nuqs).
// See CLAUDE.md → State.

const CHANGE = "clippifi:tab-state";

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE, onChange);
    window.removeEventListener("storage", onChange);
  };
}

type Where = "tab" | "device";
const store = (where: Where) => (where === "device" ? localStorage : sessionStorage);

function read(key: string, where: Where): string | null {
  try {
    return store(where).getItem(key);
  } catch {
    return null; // private windows can block storage
  }
}

function write(key: string, raw: string | null, where: Where) {
  try {
    if (raw === null) store(where).removeItem(key);
    else store(where).setItem(key, raw);
  } catch {
    // storage blocked: the value still works in memory until the page closes
  }
  window.dispatchEvent(new Event(CHANGE));
}

/**
 * Like useState, but kept under `key` ("clippifi:<area>:<what>"): in this tab (default), or on
 * this device for things a person would expect to find again in a new tab (a campaign draft,
 * sample "saved" settings). Neither reaches another device: that needs the engine (E2). Values must be
 * JSON. The server and first paint use `initial`; the saved value follows straight after.
 * Returns [value, set, clear]; clear forgets the saved value (after a form is sent).
 */
export function useTabState<T>(key: string, initial: T, where: Where = "tab") {
  const [first] = useState(initial); // the first render's value, stable after
  const raw = useSyncExternalStore(
    subscribe,
    () => read(key, where),
    () => null,
  );
  const value = useMemo<T>(() => {
    if (raw === null) return first;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return first;
    }
  }, [raw, first]);

  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      const saved = read(key, where);
      let prev = first;
      if (saved !== null) {
        try {
          prev = JSON.parse(saved) as T;
        } catch {}
      }
      const value = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
      write(key, JSON.stringify(value), where);
    },
    [key, where, first],
  );
  const clear = useCallback(() => write(key, null, where), [key, where]);

  return [value, set, clear] as const;
}
