"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";

// Last-resort error screen for errors the rest of the app didn't catch. Reports the
// error to Sentry and offers a reload. It replaces the root layout, so it brings its
// own <html> and <body> and uses plain styles.
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "Inter, system-ui, sans-serif", background: "#ffdf1e", color: "#000" }}>
        <main style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <div style={{ maxWidth: 460, textAlign: "center" }}>
            <h1 style={{ fontSize: "2.5rem", lineHeight: 1.05, letterSpacing: "-0.03em", fontWeight: 600, margin: "0 0 16px" }}>Something went wrong</h1>
            <p style={{ fontSize: "1.125rem", lineHeight: 1.5, color: "rgb(0 0 0 / 0.7)", margin: "0 0 28px" }}>
              We&apos;ve been notified and are looking into it. Reload the page to try again.
            </p>
            <button
              onClick={() => window.location.reload()}
              style={{ height: 48, padding: "0 24px", border: 0, borderRadius: 999, background: "#383836", color: "#fff", fontSize: 16, fontWeight: 600, cursor: "pointer" }}
            >
              Reload
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
