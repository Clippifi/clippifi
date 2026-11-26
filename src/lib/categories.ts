// The core categories we launch with (decided 2026-11-18): used by the brand profile, the
// campaign wizard, creator onboarding and, later, the Discover filter. The longer list comes later.
export const CORE_CATEGORIES = [
  "Entertainment",
  "Music",
  "Gaming",
  "Sports",
  "Technology",
  "Finance",
  "Business",
  "Lifestyle",
  "Health and wellness",
  "Education",
  "Gambling",
  "Personal brand",
  "Consumer brand",
  "News and politics",
  "Events",
  "Arts and design",
  "Faith and spirituality",
] as const;

export type Category = (typeof CORE_CATEGORIES)[number];
