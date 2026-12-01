"use client";

import { useEffect } from "react";

// Notes whether the last input was a pointer (mouse, finger, pen) or the keyboard, on <html
// data-input>, so globals.css shows focus rings only to keyboard users. Radix tabs and popovers
// move focus on click, which browsers otherwise treat like keyboard focus.
export function FocusModality() {
  useEffect(() => {
    const root = document.documentElement;
    const pointer = () => (root.dataset.input = "pointer");
    const keyboard = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || ["Shift", "Meta", "Control", "Alt"].includes(e.key)) return;
      root.dataset.input = "keyboard";
    };
    window.addEventListener("pointerdown", pointer, true);
    window.addEventListener("keydown", keyboard, true);
    return () => {
      window.removeEventListener("pointerdown", pointer, true);
      window.removeEventListener("keydown", keyboard, true);
    };
  }, []);
  return null;
}
