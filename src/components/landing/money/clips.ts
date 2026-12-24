// The clips on the landing page: light copies (432x768, 7 seconds, no sound) of licensed stock clips.
// Views and earnings are examples, not real results.
export type LandingClip = { id: string; alt: string; views: number };

const clip = (id: string, alt: string, views: number): LandingClip => ({ id, alt, views });

export const CLIPS = {
  creator: clip("creator", "A creator recording at her desk", 48_200),
  ramen: clip("ramen", "A creator being filmed eating ramen", 12_400),
  mop: clip("mop", "A man singing into a mop", 86_900),
  talk: clip("talk", "A creator talking to the camera", 21_300),
  dance: clip("dance", "Two friends dancing", 64_700),
  phone: clip("phone", "A man smiling at his phone", 9_800),
  gym: clip("gym", "A man training with battle ropes", 33_500),
  mic: clip("mic", "A podcaster talking into a microphone", 27_600),
  skincare: clip("skincare", "A woman showing her skincare routine", 41_100),
  dessert: clip("dessert", "A woman with a dessert in a café", 7_900),
  ringlight: clip("ringlight", "Two friends filming in front of a ring light", 52_300),
  drums: clip("drums", "A drummer singing in a studio", 18_700),
  ladle: clip("ladle", "A woman singing into a ladle", 73_400),
  street: clip("street", "A creator filming herself on the street", 15_200),
} as const;

export const earned = (views: number) => views * 0.003;

export const USD = { style: "currency", currency: "USD" } as const;
