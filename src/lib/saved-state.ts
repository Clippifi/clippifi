// Everything Clippifi keeps in the browser (drafts, half-filled forms, sample actions) starts
// with "clippifi:". It belongs to one account: it's cleared on sign-out, and when a different
// account opens the app on this browser (the inline script in src/components/storage-owner.tsx). The engine (E2) replaces most of it.

const PREFIX = "clippifi:";

function clear(store: Storage) {
  for (const key of Object.keys(store)) if (key.startsWith(PREFIX)) store.removeItem(key);
}

/** Forget everything this browser kept for the signed-in account. */
export function clearSavedState() {
  try {
    clear(localStorage);
    clear(sessionStorage);
  } catch {
    // storage blocked: nothing was saved
  }
}
