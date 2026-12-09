// The name people see in the app and brands see on clips. Free to choose (what they post under);
// the legal payout name comes from the identity check at the first withdrawal.

export const NAME_MIN = 2;
export const NAME_MAX = 50;

/** Spaces tidied: trimmed, runs of spaces made one. */
export function cleanName(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** Why this name can't be saved, or null when it can. */
export function nameProblem(text: string): string | null {
  const name = cleanName(text);
  if (name.length < NAME_MIN) return `At least ${NAME_MIN} letters.`;
  if (name.length > NAME_MAX) return `Up to ${NAME_MAX} characters.`;
  if (!/\p{L}/u.test(name)) return "Use at least one letter.";
  return null;
}
