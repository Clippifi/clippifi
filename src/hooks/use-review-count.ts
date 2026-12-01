import { useSyncExternalStore } from "react";

// How many clips are waiting for the brand's review, shared by the Submissions page (which updates
// it as the brand decides) and the menu's "Submissions" count. Only while that page is open: it
// clears the number when it closes (null), so every other page shows the server's fresh count.
let count: number | null = null;
const listeners = new Set<() => void>();

export function setReviewCount(next: number | null) {
  if (count === next) return;
  count = next;
  for (const l of listeners) l();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useReviewCount(initial: number) {
  return useSyncExternalStore(
    subscribe,
    () => count ?? initial,
    () => initial,
  );
}
