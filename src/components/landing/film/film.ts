import { CAPTION, COMMENTS, FEED_CARDS, NAME, REACTIONS, STICKERS, WALL_CLIPS } from "./cast";
import { bezier, clamp, drag, during, glide, handAt, place, pop, settle, show, steady, valueAt, type Point, type Track } from "./motion";

/**
 * The timing of the "how it works" film. The stage is 1200 x 750 and is scaled to fit its box.
 * One idea runs through it: the podcast never leaves the screen. It becomes the campaign, then the
 * clip, then many clips, then the podcast again, so the loop has no visible start.
 */
export const STEPS = [
  { name: "Launch a campaign", at: 0 },
  { name: "Find it and join", at: 7.45 },
  { name: "Cut the best 30 seconds", at: 10.75 },
  { name: "Get it approved", at: 14.3 },
  { name: "Get views, get paid", at: 17.15 },
];
export const LENGTH = 24.1;
/** The moment shown when someone has motion switched off: both sides have won. */
export const STILL = 22.3;
export const PHONE = "(max-width: 40rem)";

const JOINED = 10.7; // act one ends here
const ACT_TWO = 1.2; // act two's own clock starts this many seconds late
const PULL_BACK = 18; // act two clock: one clip becomes many
const FOLD = 21.35; // and folds back into one
const OPEN = 22.15; // which opens into the full podcast

// The phone's camera: [centre x, centre y, how wide a slice of the stage it sees].
const PHONE_CAMERA: Track<number[]> = [
  [1, [600, 355, 880]], [1.7, [560, 300, 1020]], [2.6, [560, 300, 1020]], [3.3, [600, 385, 720]], [6.5, [600, 385, 720]],
  [7.1, [600, 375, 800]], [7.42, [600, 375, 800]], [8.3, [650, 390, 540]], [8.7, [650, 390, 540]], [9.05, [700, 350, 540]],
  [9.75, [582, 385, 860]], [10.75, [582, 385, 860]], [11.4, [600, 375, 1110]], [12.35, [600, 375, 1110]], [13.1, [600, 400, 760]],
  [13.25, [600, 400, 760]], [13.8, [790, 330, 640]], [14.25, [790, 330, 640]], [14.8, [478, 375, 600]], [15, [478, 375, 600]],
  [15.65, [668, 375, 620]], [16.3, [480, 385, 800]], [17.15, [480, 385, 800]], [17.8, [600, 455, 720]], [19.2, [600, 455, 720]],
  [20.2, [600, 375, 900]], [23.3, [600, 375, 900]], [24.05, [600, 355, 880]],
];

// Act one: where the podcast is, and how big.
const CARD_AT: Track<Point> = [
  [1, [200, 130]], [1.7, [30, -150]], [2.6, [30, -150]], [3.3, [280, 64]], [6.5, [280, 64]], [7.1, [232, 168]],
  [7.42, [232, 168]], [8.35, [612, 215]], [9.05, [612, 215]], [9.75, [190, 160]],
];
const CARD_SIZE: Track<number> = [
  [1, 1], [1.7, 1.75], [2.6, 1.75], [3.3, 0.8], [6.5, 0.8], [7.1, 0.92], [7.42, 0.92], [8.35, 0.36], [9.05, 0.36], [9.75, 0.98],
];
// Presses push the card in a little, things landing on it give it a nudge: [second, how much].
const NUDGES = [[0.95, -0.03], [4.86, 0.022], [7, 0.03], [7.32, -0.05], [9.02, -0.05], [10.2, -0.02]];
const RAIL = { left: 280, right: 800, y: 668 };
const JOIN_BUTTON: Point = [190 + 150 * 0.98, 160 + 406 * 0.98];

// Act two: the editor, the review card, and the clip that travels through both.
const EDITOR: Point = [80, 50];
const TIMELINE_Y = EDITOR[1] + 520;
const REVIEW: Point = [100, 62];
const REVIEW_ZOOM = 1.26;
const inReview = (x: number, y: number): Point => [REVIEW[0] + 500 + (x - 702) * REVIEW_ZOOM, REVIEW[1] + 300 + (y - 428) * REVIEW_ZOOM];
const SLOT = inReview(336, 294); // the empty place in the review card the clip drops into
const SLOT_SIZE = (136 * REVIEW_ZOOM) / 360;
const BIG = 0.9;
const MIDDLE: Point = [600 - 180 * BIG, 375 - 320 * BIG];
const CLIP_AT: Track<Point> = [
  [12, [EDITOR[0] + 430, EDITOR[1] + 400]], [12.55, [EDITOR[0] + 745, EDITOR[1] + 30], settle], [13.05, [EDITOR[0] + 745, EDITOR[1] + 30]],
  [13.6, [330, 112]], [13.8, [330, 112]], [14.45, [520, 112]], [15.1, SLOT], [15.95, SLOT], [16.6, MIDDLE],
];
const CLIP_SIZE: Track<number> = [
  [12, 0.22], [12.55, 0.52, settle], [13.05, 0.52], [13.6, 0.82], [14.45, 0.82], [15.1, SLOT_SIZE], [15.95, SLOT_SIZE], [16.6, BIG],
];
/** A spot on the clip, so a hand can hold it while it moves. */
const onClip = (t: number, dx: number, dy: number): Point => {
  const [x, y] = valueAt(CLIP_AT, t);
  const size = valueAt(CLIP_SIZE, t);
  return [x + dx * size, y + dy * size];
};
const TRIM_LEFT: Track<number> = [[10.3, 40], [11, 430]];
const TRIM_RIGHT: Track<number> = [[11.15, 1000], [11.8, 700]];
const FIRST_VIEWS = 48_200;
const ALL_VIEWS = 2_500_000; // what a $5,000 budget buys at $2 per 1,000 views
const EARNED = 86.76;

const px = (n: number) => `${n}px`;
const clock = (seconds: number) => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor(seconds / 60) % 60;
  const s = String(seconds % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
};

export type Film = { seek: (second: number) => void; play: () => void; pause: () => void; destroy: () => void };

/** Brings the drawn stage to life. `onTime` runs on every frame with the current step and how far through it is. */
export function createFilm(box: HTMLElement, stage: HTMLElement, onTime: (step: number, progress: number) => void): Film {
  const part = (name: string) => stage.querySelector<HTMLElement>(`[data-part="${name}"]`)!;
  const parts = (name: string) => [...stage.querySelectorAll<HTMLElement>(`[data-part="${name}"]`)];
  const cream = part("cream"), world = part("world"), feed = part("feed"), feedCards = parts("feed-card");
  const review = part("review"), approved = part("approved"), editor = part("editor");
  const dimLeft = part("dim-left"), dimRight = part("dim-right"), trim = part("trim"), length = part("length");
  const podcast = part("podcast"), campaign = part("campaign"), shade = part("shade"), who = part("who"), name = part("name"), caret = part("caret");
  const meta = part("meta"), metaType = part("meta-type"), metaRate = part("meta-rate"), metaBudget = part("meta-budget");
  const launch = part("launch"), join = part("join"), joined = part("joined");
  const rail = part("rail"), railFill = part("rail-fill"), railThumb = part("rail-thumb"), cash = part("cash"), cashText = part("cash-text");
  const types = parts("type"), wall = part("wall"), wallPay = parts("wall-pay");
  const clip = part("clip"), caption = part("caption"), words = parts("word"), ownPay = part("own-pay");
  const label = part("label"), labelDot = part("label-dot"), labelText = part("label-text");
  const reactions = parts("reaction"), stickers = parts("sticker"), comments = parts("comment");
  const views = part("views"), viewsBox = part("views-box"), viewsText = part("views-text"), earned = part("earned"), earnedText = part("earned-text");
  const reactionLayer = part("reactions"), topLayer = part("stickers");
  const brand = part("brand"), creator = part("creator");
  const videos = [...stage.querySelectorAll("video")];
  const [, hisSide, hisClip] = videos;

  // Each piece exists only while it is needed; hidden layers still cost drawing time.
  const actOne: [HTMLElement, number, number][] = [
    [world, 7.36, 99], [rail, 4.5, 6.7], [cash, 4.5, 7.05], [campaign, 1.04, 99], ...types.map((el): [HTMLElement, number, number] => [el, 2.74, 4.95]),
  ];
  const actTwo = [cream, review, editor, clip, label, wall, views, earned, reactionLayer, topLayer];

  const phoneQuery = window.matchMedia(PHONE);
  let phone = phoneQuery.matches;
  let width = box.clientWidth;
  let height = box.clientHeight;
  let now = 0;

  const drawHand = (el: HTMLElement, track: Track<Point>, presses: number[], t: number) => {
    const push = presses.reduce((most, at) => Math.max(most, 1 - Math.abs(t - at) / 0.11), 0);
    const last = presses.find((at) => t >= at && t < at + 0.4);
    place(el, handAt(track, t), 1 - 0.12 * clamp(push));
    const ring = el.firstElementChild as HTMLElement;
    ring.style.opacity = last === undefined ? "0" : String(1 - (t - last) / 0.4);
    ring.style.transform = `scale(${last === undefined ? 0 : 0.3 + settle(clamp((t - last) / 0.4))})`;
  };

  const popIn = (el: HTMLElement, t: number, from: number, to: number) => {
    el.style.opacity = String(during(t, from, to, 0.12));
    el.style.transform = `scale(${0.7 + 0.3 * pop(clamp((t - from) / 0.32))})`;
  };

  // Text is measured once, not on every frame.
  let typed = -1;
  let nameWidth = 0;
  let spots: { type: Point; budget: Point } | null = null;
  const remeasure = () => {
    typed = -1;
    spots = null;
  };

  /** Act one: the podcast becomes a campaign, joins the creators' feed, and is found. */
  const drawActOne = (t: number) => {
    let [x, y] = valueAt(CARD_AT, t);
    let size = valueAt(CARD_SIZE, t);
    const onCard = (dx: number, dy: number, at = t): Point => {
      const [cx, cy] = valueAt(CARD_AT, at);
      const s = valueAt(CARD_SIZE, at);
      return [cx + dx * s, cy + dy * s];
    };
    let nudge = 1;
    for (const [at, amount] of NUDGES) {
      const u = (t - at) / 0.3;
      if (u > -0.3 && u < 1) nudge += amount * Math.sin(Math.PI * clamp((u + 0.3) / 1.3));
    }
    x += 400 * size * (1 - nudge);
    y += 225 * size * (1 - nudge);
    size *= nudge;

    const radius = px(18 / Math.max(0.5, Math.min(size, 1)) + (size < 0.6 ? 14 : 0));
    podcast.style.clipPath = "none";
    podcast.style.borderRadius = campaign.style.borderRadius = radius;
    place(podcast, [x, y], size);
    place(campaign, [x, y], size);

    // Its name is written on it.
    const leaving = 1 - clamp((t - 10.42) / 0.25);
    shade.style.opacity = String(clamp((t - 1.05) / 0.4) * leaving);
    who.style.opacity = String(clamp((t - 1.35) / 0.25) * leaving);
    who.style.transform = `translateY(${14 * (1 - settle(clamp((t - 1.35) / 0.4)))}px)`;
    if (t > 1.04) {
      const letters = Math.round(clamp((t - 1.6) / 0.95) * NAME.length);
      if (letters !== typed) {
        typed = letters;
        name.textContent = NAME.slice(0, letters);
        nameWidth = name.offsetWidth;
      }
      spots ??= {
        type: [meta.offsetLeft + metaType.offsetLeft + metaType.offsetWidth / 2, meta.offsetTop + 16],
        budget: [meta.offsetLeft + metaBudget.offsetLeft + metaBudget.offsetWidth / 2, meta.offsetTop + 16],
      };
    }
    name.style.opacity = String(leaving);
    caret.style.left = px(36 + nameWidth + 6);
    caret.style.opacity = t > 1.45 && t < 2.85 ? "1" : "0";
    metaType.style.opacity = String(clamp((t - 4.84) / 0.08) * leaving);
    metaRate.style.opacity = String(clamp((t - 6.98) / 0.25) * leaving);
    metaBudget.style.opacity = String(clamp((t - 6.94) / 0.08) * leaving);
    popIn(launch, t, 6.85, 7.4);
    popIn(join, t, 9.6, 10.2);
    popIn(joined, t, 10.2, 10.42);

    const launchAt = onCard(170, 404, 7.42);
    const brandHand: Track<Point> = [
      [0, [1250, 820]], [0.75, [640, 400]], [1.05, [640, 400]], [1.6, onCard(52, 322, 1.7)], [2.55, onCard(612, 322, 1.7), steady],
      [3.4, phone ? [770, 665] : [1010, 640]], [4, phone ? [480, 552] : [258, 612]], [4.2, phone ? [480, 552] : [258, 612]],
      [4.95, [RAIL.left + 2, RAIL.y + 10]], [5.25, [RAIL.left + 2, RAIL.y + 10]], [6.25, [RAIL.right + 2, RAIL.y + 10], drag],
      [6.45, [RAIL.right + 2, RAIL.y + 10]], [7.2, launchAt], [7.42, launchAt], [8.15, [-260, 640]],
    ];
    const found = onCard(430, 270, 8.9);
    const creatorHand: Track<Point> = [
      [7.95, [1300, 820]], [8.4, [phone ? 480 : 380, 560]], [8.9, found], [9.1, found], [10.02, JOIN_BUTTON], [JOINED, JOIN_BUTTON],
    ];
    const hand = valueAt(brandHand, t);
    const seeker = valueAt(creatorHand, t);

    // The type: choices lift under the hand like keys, one is pressed, the rest drop, and it flies onto the card.
    const typeSpot: Point = [x + (spots?.type[0] ?? 0) * size, y + (spots?.type[1] ?? 0) * size];
    types.forEach((el, i) => {
      const restX = phone ? [372, 616][i % 2] : 147 + 231 * i;
      const restY = phone ? (i < 2 ? 492 : 600) : 548;
      const sameRow = phone ? Math.exp(-(((hand[1] - restY - 50) / 70) ** 2)) : Number(hand[1] > 520);
      const near = t < 4.2 ? Math.exp(-(((hand[0] - restX - 106) / 135) ** 2)) * clamp((t - 3.2) / 0.2) * sameRow : 0;
      const drop = phone ? 420 : 260;
      let cx = restX;
      let cy = restY + (phone ? 420 : 230) * (1 - settle(clamp((t - 2.8 - i * 0.07) / 0.5))) - 20 * near;
      let s = 1 + 0.15 * near;
      let opacity = t > 2.75 ? 1 : 0;
      if (i > 0) {
        const fall = clamp((t - 4.2 - (3 - i) * 0.05) / 0.32);
        cy += drop * fall * fall;
        if (fall >= 1) opacity = 0;
      } else {
        el.style.background = t > 4.1 ? "#111" : "#fff";
        el.style.color = t > 4.1 ? "#fff" : "#111";
        if (t < 4.2) s *= 1 - 0.09 * clamp(1 - Math.abs(t - 4.1) / 0.1);
        const fly = glide(clamp((t - 4.24) / 0.62));
        cx += (typeSpot[0] - 106 - cx) * fly;
        cy += (typeSpot[1] - 44 - cy) * fly - 70 * Math.sin(Math.PI * fly);
        s += (0.66 - s) * fly;
        opacity *= 1 - clamp((t - 4.82) / 0.1);
      }
      place(el, [cx, cy], s, opacity);
    });

    // The budget: the number grows as the money grows, then lands on the card.
    const dragged = valueAt([[5.25, 0], [6.25, 1, drag]], t);
    const shown = settle(clamp((t - 4.55) / 0.5));
    const away = glide(clamp((t - 6.5) / 0.5));
    place(rail, [RAIL.left, RAIL.y - 9 + 60 * (1 - shown)], 1, shown * (1 - clamp((t - 6.45) / 0.2)));
    rail.style.transform += ` scaleX(${1 - 0.9 * glide(clamp((t - 6.45) / 0.35))})`;
    railFill.style.width = px((RAIL.right - RAIL.left) * dragged + 24);
    railThumb.style.left = px((RAIL.right - RAIL.left) * dragged - 24);
    const budgetSpot: Point = [x + (spots?.budget[0] ?? 0) * size, y + (spots?.budget[1] ?? 0) * size];
    const cashSize = (0.6 + 0.4 * dragged) * (1 - 0.83 * away);
    const cashX = 600 + (budgetSpot[0] - 600) * settle(away);
    const cashY = 552 + 40 * (1 - shown) + (budgetSpot[1] - 552) * away + 34 * Math.sin(Math.PI * away);
    cashText.textContent = `$${(Math.round(100 * dragged) * 50).toLocaleString("en-US")}`;
    cash.style.color = away > 0.55 ? "#fff" : "#111";
    place(cash, [cashX - 600 * cashSize, cashY - 75 * cashSize], cashSize, shown * (1 - clamp((t - 6.92) / 0.1)));

    // Launch: the creators' world opens out of the button while the camera pulls back.
    const opening = valueAt([[7.38, 0], [8.25, 1500, bezier(0.5, 0, 0.3, 1)]], t);
    const [ox, oy] = onCard(170, 404, 7.3);
    world.style.clipPath = `circle(${opening}px at ${ox}px ${oy + 600}px)`;
    feed.style.transform = `translate(${x}px,${y}px) scale(${size})`;
    if (t > 7.37) {
      const picked = clamp((t - 8.72) / 0.25);
      const gone = 1 - clamp((t - 9.15) / 0.4);
      feedCards.forEach((el, i) => {
        const card = FEED_CARDS[i];
        const cx = x + (card.x + 400) * size;
        const cy = y + (card.y + 225) * size;
        const outside = cx < -400 * size - 20 || cx > 1220 + 400 * size || cy < -225 * size - (phone ? 320 : 20) || cy > (phone ? 1070 : 770) + 225 * size;
        el.style.visibility = outside || gone <= 0 ? "hidden" : "visible";
        if (outside) return;
        const near = t > 8 && t < 9.05 ? Math.exp(-((Math.hypot(seeker[0] - cx, seeker[1] - cy) / 150) ** 2)) : 0;
        el.style.opacity = String((1 - 0.6 * picked) * gone);
        el.style.transform = `translate(${card.x}px,${card.y}px) scale(${1 + 0.07 * near})`;
      });
    }
    drawHand(brand, brandHand, [0.95, 4.1, 5.2, 7.32], t);
    drawHand(creator, creatorHand, [9.02, 10.2], t);
  };

  /** Reactions rise from the clips, three stick to the number, and comments arrive. */
  const drawReactions = (t: number) => {
    REACTIONS.forEach((r, i) => {
      const el = reactions[i];
      const p = (t - r.at) / r.life;
      show(el, p > 0 && p < 1, "block");
      if (p <= 0 || p >= 1) return;
      const s = r.size * (p < 0.16 ? pop(p / 0.16) : 1);
      el.style.opacity = String(1 - clamp((p - 0.72) / 0.28));
      el.style.transform = `translate(${r.x + 20 * Math.sin(p * 5 + i) - 50}px,${r.y - r.up * (1 - (1 - p) ** 1.6) - 50}px) rotate(${11 * Math.sin(p * 6 + i * 2)}deg) scale(${s})`;
    });
    const staying = 1 - glide(clamp((t - FOLD + 0.05) / 0.28));
    STICKERS.forEach((s, i) => {
      const el = stickers[i];
      const p = (t - s.at) / 0.17;
      const visible = p > 0 && staying > 0;
      show(el, visible, "block");
      if (!visible) return;
      // It comes at you large, slaps down, and shakes once.
      const land = clamp(p) ** 2;
      const after = t - s.at - 0.17;
      const wobble = after > 0 ? 9 * Math.exp(-after * 9) * Math.sin(after * 34) : -22 * (1 - land);
      el.style.opacity = String(clamp(p * 2.5));
      el.style.transform = `translate(${s.x - 50}px,${s.y - 50}px) rotate(${s.turn + wobble}deg) scale(${s.size * (2.3 - 1.3 * land) * staying})`;
    });
    COMMENTS.forEach((c, i) => {
      const el = comments[i];
      const p = clamp((t - c.at) / 0.34);
      const visible = p > 0 && staying > 0;
      show(el, visible, "block");
      if (!visible) return;
      const [cx, cy] = phone ? c.tall : c.wide;
      el.style.opacity = String(clamp(p * 3) * staying);
      el.style.transform = `translate(${cx}px,${cy + 26 * (1 - settle(p))}px) scale(${(0.8 + 0.2 * pop(p)) * (phone ? 1.3 : 1)})`;
    });
  };

  /** Act two: cut, hand over, approve, and both sides win. */
  const drawActTwo = (t: number) => {
    const below = phone ? 1100 : 800; // the phone sees further down, so things wait further down
    cream.style.transform = `translateX(${valueAt([[13.95, 0], [14.75, -1200]], t)}px)`;
    place(review, [REVIEW[0] + valueAt([[14.25, 1200], [15.1, 0]], t), REVIEW[1] + valueAt([[15.95, 0], [16.55, phone ? 1400 : 800]], t)]);
    approved.style.opacity = String(clamp((t - 15.68) / 0.12));

    // The podcast: first in the editor, then at the very end the clip opens back up into it.
    podcast.style.borderRadius = "18px";
    podcast.style.clipPath = t > OPEN - 0.2 ? `inset(0 0 0 ${valueAt([[OPEN, 50], [LENGTH - ACT_TWO - 0.05, 0]], t)}% round 18px)` : "none";
    if (t < 14) {
      const inEditor: Point = [EDITOR[0] + 40, EDITOR[1] + 30];
      const at = valueAt<Point>([[9.6, [190, 160]], [10.2, inEditor, settle], [13.05, inEditor], [13.6, [EDITOR[0] + 40, phone ? 1250 : 830]]], t);
      place(podcast, at, valueAt([[9.6, 0.98], [10.2, 0.76, settle]], t), 1 - clamp((t - 13.6) / 0.1));
    } else {
      const end = LENGTH - ACT_TWO - 0.05;
      place(podcast, valueAt<Point>([[OPEN, [MIDDLE[0] - 324, MIDDLE[1] + 27]], [end, [200, 130]]], t), valueAt([[OPEN, 0.81], [end, 1]], t), t > OPEN - 0.02 ? 1 : 0);
    }

    // The editor: both ends of the timeline close in on the best 30 seconds.
    place(editor, [EDITOR[0], EDITOR[1] + valueAt([[9.5, below], [10.1, 0, settle], [13.05, 0], [13.6, below]], t)]);
    const left = valueAt(TRIM_LEFT, t);
    const right = valueAt(TRIM_RIGHT, t);
    dimLeft.style.width = px(left - 40);
    dimRight.style.left = px(right);
    dimRight.style.width = px(1000 - right);
    trim.style.left = px(left);
    trim.style.width = px(right - left);
    length.style.left = px((left + right) / 2);
    length.textContent = clock(Math.round(30 + 4330 * ((right - left - 270) / 690) ** 2));

    // The clip is one object from the cut to the end. It never leaves the screen.
    let at = valueAt(CLIP_AT, t);
    let size = valueAt(CLIP_SIZE, t);
    if (t > PULL_BACK) {
      size = valueAt([[PULL_BACK, BIG], [PULL_BACK + 1, 0.37], [FOLD, 0.37], [FOLD + 0.7, BIG]], t);
      at = [600 - 180 * size, 375 - 320 * size];
    }
    const closing = clamp((t - OPEN + 0.3) / 0.3);
    place(clip, at, size, t >= 12 && t <= OPEN + 0.02 ? clamp((t - 12) / 0.12) : 0);
    clip.style.borderRadius = px((26 / Math.max(size, 0.45)) * 0.8);
    clip.style.clipPath = closing ? `inset(${4.7 * glide(closing)}% 0 ${25 * glide(closing)}% 0 round 22px)` : "none";
    words.forEach((el, i) => (el.style.opacity = t > 12.4 + i * 0.08 ? "1" : "0"));
    caption.style.opacity = String(1 - clamp((t - PULL_BACK + 0.05) / 0.2));

    // One label follows the clip and says where it is.
    const [status, colour] = t < 14.6 ? ["Submitted", "#d29a00"] : t < 15.68 ? ["In review", "#2f7de1"] : ["Earning", "#1f9d50"];
    const jump = [13.77, 14.6, 15.68].reduce((most, x) => Math.max(most, t >= x && t < x + 0.3 ? 1 - (t - x) / 0.3 : 0), 0);
    labelText.textContent = status;
    labelDot.style.background = colour;
    place(label, [at[0] - 22, at[1] - 20], (1 + 0.09 * jump) * (phone ? 1.4 : 1), during(t, 13.77, PULL_BACK, 0.15));

    // The camera pulls back: one podcast, many clips, every one paid.
    const wallOn = t > PULL_BACK && t < FOLD + 0.8;
    place(wall, at, size, wallOn ? Math.min(clamp((t - PULL_BACK) / 0.3), 1 - clamp((t - FOLD - 0.45) / 0.25)) : 0);
    const payIn = (el: HTMLElement, from: number) => {
      const p = t > PULL_BACK ? settle(clamp((t - from) / 0.35)) * (1 - clamp((t - FOLD) / 0.2)) : 0;
      el.style.opacity = String(p);
      el.style.transform = `translateY(${40 * (1 - p)}px)`;
    };
    if (wallOn) wallPay.forEach((el, i) => payIn(el, PULL_BACK + 0.55 + WALL_CLIPS[i].far * 0.11));
    payIn(ownPay, PULL_BACK + 0.3);

    // The creator's number, and the brand's: this clip's views first, then it climbs with every clip.
    const count = valueAt([[16.6, 0], [17.6, 1, settle]], t);
    const rise = valueAt([[16.45, 24], [16.95, 0, settle]], t);
    const climb = valueAt([[18.15, 0], [19.75, 1, bezier(0.3, 0, 0.25, 1)]], t);
    const forward = valueAt([[PULL_BACK, 0], [19.05, 1]], t);
    const total = climb ? FIRST_VIEWS * (ALL_VIEWS / FIRST_VIEWS) ** climb : FIRST_VIEWS * count;
    viewsText.textContent = total >= 999_500 ? `${(total / 1e6).toFixed(1)}M` : `${(total / 1e3).toFixed(climb > 0.02 ? 0 : 1)}K`;
    earnedText.textContent = `$${(EARNED * count).toFixed(2)}`;
    const hit = STICKERS.reduce((sum, s) => sum + (t > s.at + 0.13 && t < s.at + 0.43 ? Math.sin((Math.PI * (t - s.at - 0.13)) / 0.3) : 0), 0);
    const viewsSize = 0.8 + 0.95 * forward + 0.06 * hit;
    const [fromX, fromY] = phone ? [800, 745] : [981, 291];
    const viewsX = fromX + (600 - fromX) * forward;
    const viewsY = fromY + rise + (372 - fromY) * forward;
    place(earned, phone ? [278, 690 + rise] : [72, 235 + rise], 0.8, during(t, 16.45, PULL_BACK, 0.2));
    place(views, [viewsX - 170 * viewsSize, viewsY - 69 * viewsSize], viewsSize, during(t, 16.45, FOLD, 0.2));
    viewsBox.style.opacity = String(clamp((t - PULL_BACK) / 0.2));
    drawReactions(t);

    const drop: Point = [SLOT[0] + 136, SLOT[1] + 107];
    const approve = inReview(775, 626);
    const watching: Point = phone ? [800, 800] : [965, 440];
    const beside: Point = phone ? [890, 530] : [960, 520];
    drawHand(brand, [
      [13.8, [-260, 500]], [13.81, [1420, 420]], [13.9, [1420, 420]], [14.45, onClip(14.45, 285, 225)], [14.55, onClip(14.45, 285, 225)],
      [15.05, drop], [15.1, drop], [15.5, approve], [15.9, approve], [16.6, watching], [PULL_BACK, watching], [19.2, beside], [FOLD, beside],
      [21.95, [1420, 640]],
    ], [14.5, 15.65], t);
    const payday: Point = phone ? [370, 800] : [150, 440];
    drawHand(creator, [
      [9.5, JOIN_BUTTON], [10.15, [EDITOR[0] + 46, TIMELINE_Y]], [10.3, [EDITOR[0] + 46, TIMELINE_Y]], [11, [EDITOR[0] + 436, TIMELINE_Y]],
      [11.15, [EDITOR[0] + 994, TIMELINE_Y]], [11.8, [EDITOR[0] + 694, TIMELINE_Y]], [12.1, [EDITOR[0] + 694, TIMELINE_Y]],
      [13.55, onClip(13.6, 50, 215)], [13.8, onClip(13.8, 50, 215)], [14.35, onClip(14.35, 50, 215)], [14.95, [-220, 520]], [16, [-220, 470]],
      [16.6, payday], [PULL_BACK, payday], [18.6, [-220, 520]],
    ], [10.25, 11.95, 13.75], t);
  };

  const draw = () => {
    if (phone) {
      const [x, y, slice] = valueAt(PHONE_CAMERA, now);
      const k = width / slice;
      stage.style.transform = `translate(${width / 2 - x * k}px,${height / 2 - y * k}px) scale(${k})`;
    } else {
      stage.style.transform = `scale(${width / 1200})`;
    }
    const first = now < JOINED;
    for (const [el, from, to] of actOne) show(el, first && now >= from && now < to);
    for (const el of actTwo) show(el, !first);
    if (first) drawActOne(now);
    else drawActTwo(now - ACT_TWO);
    const step = STEPS.findLastIndex((s) => now >= s.at);
    const from = STEPS[step].at;
    onTime(step, (now - from) / ((STEPS[step + 1]?.at ?? LENGTH) - from));
  };

  // Both copies of his video show the same moment, so the hand-over at the end can't be seen.
  const matchVideos = () => {
    if (now < 12.5 && Math.abs(hisSide.currentTime - hisClip.currentTime) > 0.08) hisClip.currentTime = hisSide.currentTime;
  };

  let frame = 0;
  let last = 0;
  let sync = 0;
  const tick = (time: number) => {
    now = (now + Math.min(0.05, Math.max(0, time - last) / 1000)) % LENGTH; // the first frame's clock can run a hair behind
    last = time;
    draw();
    frame = requestAnimationFrame(tick);
  };
  const pause = () => {
    cancelAnimationFrame(frame);
    clearInterval(sync);
    frame = 0;
    videos.forEach((v) => v.pause());
  };
  const resize = new ResizeObserver(() => {
    phone = phoneQuery.matches;
    width = box.clientWidth;
    height = box.clientHeight;
    draw();
  });
  resize.observe(box);
  document.fonts.ready.then(remeasure);

  return {
    seek(second) {
      now = second;
      draw();
    },
    play() {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
      sync = window.setInterval(matchVideos, 1000);
      videos.forEach((v) => v.play().catch(() => {})); // a browser may refuse: the still behind it stays
    },
    pause,
    destroy() {
      pause();
      resize.disconnect();
    },
  };
}

export const CAPTION_WORDS = CAPTION.split(" ");
