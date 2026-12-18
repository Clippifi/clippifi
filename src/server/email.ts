import "server-only";

// Local test accounts: in development only, mail to any @clippifi.test address is printed
// to the terminal instead of sent, so you can sign in as test creators and brands without
// real inboxes. Production never takes this path (NODE_ENV is "production" there).
const isLocalTestAddress = (to: string) =>
  process.env.NODE_ENV === "development" && to.trim().toLowerCase().endsWith("@clippifi.test");

// Sends transactional email through Resend's HTTP API. Without RESEND_API_KEY
// (local dev) the email is printed to the terminal instead. Throws when Resend refuses it.
// `idempotencyKey` makes a retried send (same key within 24 hours) go out only once.
export async function sendEmail({
  to,
  subject,
  text,
  idempotencyKey,
}: {
  to: string;
  subject: string;
  text: string;
  idempotencyKey?: string;
}) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey || isLocalTestAddress(to)) {
    const line = `\n[email] ${new Date().toISOString()} to ${to}: ${subject}\n${text}\n`;
    console.info(line);
    // Also kept in .data/dev-mail.log (git-ignored), so whoever didn't start the server, such as
    // a coding agent, can read sign-in codes without access to the terminal.
    if (process.env.NODE_ENV === "development") {
      const { appendFile, mkdir } = await import("node:fs/promises");
      await mkdir(".data", { recursive: true });
      await appendFile(".data/dev-mail.log", line).catch(() => {});
    }
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? "Clippifi <onboarding@resend.dev>",
      to,
      subject,
      text,
    }),
  });
  if (!res.ok) throw new Error(`Resend failed (${res.status}): ${await res.text()}`);
}

export type SendEmail = typeof sendEmail;
