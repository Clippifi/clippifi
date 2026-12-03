"use client";

// Mounted first in every signed-in frame: what the browser kept ("clippifi:" keys: drafts,
// half-filled forms) belongs to one account. When a different account opens the app here, it's
// cleared; the same account signing out and back in keeps its unfinished drafts.
//
// The check runs while this component renders, which is before its later siblings (the pages
// that read saved drafts) render, on a fresh load and on in-app navigation alike. An inline
// <script> only runs on a fresh load, so it missed a sign-in that moved pages in the app.

function claimSavedState(userId: string) {
  if (typeof window === "undefined") return;
  try {
    if (localStorage.getItem("clippifi:owner") === userId) return;
    for (const store of [localStorage, sessionStorage]) {
      for (const key of Object.keys(store)) if (key.startsWith("clippifi:")) store.removeItem(key);
    }
    localStorage.setItem("clippifi:owner", userId);
  } catch {
    // storage blocked: nothing was saved
  }
}

export function StorageOwner({ userId }: { userId: string }) {
  claimSavedState(userId);
  return null;
}
