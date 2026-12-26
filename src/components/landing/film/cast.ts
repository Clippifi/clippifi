// Who and what appears in the film. Every campaign, name and number here is an example.
export const ART = "/landing/film";

export const NAME = "Clip the Founders Podcast";
export const CAPTION = "The first hire is the hardest";

/** The other campaigns in the creators' feed. */
const FEED = [
  ["Film your ramen night", "Noodle Bar"], ["Use our new single", "Night Drive"], ["Clip our toughest workouts", "Forge Gym"],
  ["Your morning skincare", "Dew Skin"], ["A day in your city", "Side Street"], ["Dance to the chorus", "Pop Radar"],
  ["Show us your dessert", "Sugar Lane"], ["Review this tripod", "Steady Co"], ["Clip the late show", "Afterhours"],
  ["Friends around a table", "Commons"], ["Tell your first-job story", "First Shift"], ["Try the clay mask", "Dew Skin"],
  ["Sing it at home", "Night Drive"], ["Your best thrift find", "Second Rail"], ["Clip the money hour", "Penny Talk"],
  ["Two-step challenge", "Pop Radar"], ["Show your home screen", "Tapwell"], ["Kitchen karaoke", "Noodle Bar"],
] as const;

/** Feed cards around ours, measured from our card's corner. Every other row is shifted, like bricks. */
export const FEED_CARDS = [-2, -1, 0, 1, 2].flatMap((row) =>
  [-3, -2, -1, 0, 1, 2]
    .filter((col) => col !== 0 || row !== 0)
    .map((col) => {
      const art = (col + row * 6 + 36) % 18;
      return { art: `feed${art}`, title: FEED[art][0], brand: FEED[art][1], x: col * 860 + (row % 2 ? 430 : 0), y: row * 510 };
    }),
);

const PAID = ["50.22", "16.92", "63.36", "56.88", "27.18", "41.04", "72.00", "22.50", "33.66", "79.38", "11.34", "36.72", "19.44"];

/** The clips around ours when the camera pulls back at the end. `far` is how far each is from the middle. */
export const WALL_CLIPS = [-4, -3, -2, -1, 0, 1, 2, 3, 4]
  .flatMap((col) => [-2, -1, 0, 1, 2].map((row) => ({ col, row })))
  .filter(({ col, row }) => col !== 0 || row !== 0)
  .map(({ col, row }, i) => ({
    art: `${(col + row) & 1 ? "a" : "b"}${(col * 2 + row * 3 + 40) % 5}`,
    paid: PAID[i % PAID.length],
    far: Math.hypot(col, row * 1.6),
    x: col * 388,
    y: row * 668 + (col % 2 ? 150 : 0),
  }));

export const FILM_STRIP = ["a0", "b0", "a1", "b1", "a2", "a3", "b2", "b3", "b4", "b2", "a4", "b0", "a1", "b1", "a2", "b3", "a3", "b4"];

// The same "random" numbers every time, so the film plays identically on every visit.
const chance = (n: number) => {
  const x = Math.sin(n * 127.1 + 3.7) * 43758.5453;
  return x - Math.floor(x);
};
const KINDS = ["heart", "joy", "fire", "heart", "clap", "eyes", "thumb", "mind"];

/** Reactions: a few beside the first clip, then a flood from every clip while the views climb. */
export const REACTIONS = [
  ...["heart", "heart", "joy", "heart", "fire", "clap", "heart"].map((kind, i) => ({
    kind, at: 16.72 + i * 0.2, x: 742 + 34 * chance(i + 50), y: 650, up: 360 + 90 * chance(i), size: 0.52 + 0.16 * chance(i + 9), life: 1.25,
  })),
  ...Array.from({ length: 46 }, (_, i) => ({
    kind: KINDS[i % 8], at: 18.12 + 1.85 * (i / 46) ** 0.78, x: 50 + 1100 * ((i * 0.618 + 0.13) % 1), y: 430 + 400 * chance(i + 20),
    up: 300 + 230 * chance(i + 40), size: 0.55 + 0.62 * chance(i + 70), life: 1.15 + 0.4 * chance(i + 90),
  })),
];

/** The three that slap onto the number like stickers. */
export const STICKERS = [
  { kind: "heart", at: 19.72, x: 235, y: 205, turn: -14, size: 1.5 },
  { kind: "thumb", at: 19.95, x: 962, y: 198, turn: 13, size: 1.65 },
  { kind: "thumb", at: 20.18, x: 236, y: 542, turn: -9, size: 1.6 },
];

export const COMMENTS = [
  { text: "Sent this to my boss", at: 19.35, wide: [56, 52], tall: [180, -75] },
  { text: "This is so true", at: 19.75, wide: [742, 58], tall: [560, 40] },
  { text: "Need the full episode", at: 20.4, wide: [330, 622], tall: [330, 660] },
];
