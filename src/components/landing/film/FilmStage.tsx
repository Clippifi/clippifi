import { memo } from "react";
import { Check, ImageIcon, Music, Scissors, VerifiedBadge, Video } from "@/components/icons";
import { ART, COMMENTS, FEED_CARDS, FILM_STRIP, REACTIONS, STICKERS, WALL_CLIPS } from "./cast";
import { CAPTION_WORDS } from "./film";
import s from "./film.module.css";

const art = (name: string) => ({ backgroundImage: `url(${ART}/${name}.webp)` });

const TYPES = [
  { name: "Clipping", Icon: Scissors },
  { name: "UGC", Icon: Video },
  { name: "Sound", Icon: Music },
  { name: "Logo", Icon: ImageIcon },
];

const WAVE = Array.from({ length: 192 }, (_, i) => 14 + 66 * Math.abs(Math.sin(i * 0.55) * Math.cos(i * 0.21 + 1)));

function Clip({ who, className }: { who: "man" | "woman"; className?: string }) {
  return (
    <div className={`${s.video} ${className ?? ""}`} style={art(who)}>
      <video src={`${ART}/${who}.mp4`} muted loop playsInline preload="auto" />
    </div>
  );
}

function Hand({ part, face }: { part: string; face: string }) {
  return (
    <div data-part={part} className={`${s.hand} ${s[part]}`}>
      <span className={s.ring} />
      <svg viewBox="0 0 24 24">
        <path d="M3 2.5 20.5 10l-7.4 2.6L10 20.5Z" fill="#262625" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
      <span className={s.face} style={art(face)} />
    </div>
  );
}

/**
 * Everything the film can show, drawn once. `film.ts` finds each piece by its `data-part` and moves it,
 * so React never re-renders while the film plays. `data-flow` marks boxes whose contents sit in a normal row.
 */
export const FilmStage = memo(function FilmStage({ ref }: { ref: React.Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} className={s.stage} aria-hidden="true">
      <div data-part="cream" className={s.cream} />
      <div data-part="world" className={s.cream}>
        <div data-part="feed" className={s.feed}>
          {FEED_CARDS.map((card, i) => (
            <div key={i} data-part="feed-card" className={s.feedCard} style={art(card.art)}>
              <span className={s.feedTitle}>{card.title}</span>
              <span className={s.feedBrand}>{card.brand}</span>
            </div>
          ))}
        </div>
      </div>

      <div data-part="review" className={s.review}>
        <div className={s.reviewZoom}>
          <div className={s.reviewShot} style={art("review")} />
          <div className={s.reviewSlot} />
          <div data-part="approved" data-flow className={s.approved}>
            <Check /> Approved
          </div>
        </div>
      </div>

      <div data-part="editor" className={s.editor}>
        <div data-flow className={s.strip}>
          {FILM_STRIP.map((frame, i) => (
            <span key={i} style={art(frame)} />
          ))}
        </div>
        <div className={s.wave}>
          <svg viewBox="0 0 960 100" preserveAspectRatio="none">
            {WAVE.map((h, i) => (
              <rect key={i} x={i * 5} y={(50 - h / 2).toFixed(2)} width="2.6" height={h.toFixed(2)} rx="1.3" />
            ))}
          </svg>
        </div>
        <div data-part="dim-left" className={s.dim} style={{ left: 40 }} />
        <div data-part="dim-right" className={s.dim} />
        <div data-part="trim" className={s.trim} />
        <div data-part="length" className={s.length} />
      </div>

      <div data-part="podcast" className={s.podcast}>
        <Clip who="woman" />
        <Clip who="man" className={s.right} />
      </div>
      <div data-part="campaign" className={s.campaign}>
        <div data-part="shade" className={s.shade} />
        <div data-part="who" data-flow className={s.who}>
          <span className={s.logo} />
          Studio Nine
          <VerifiedBadge className="size-6" />
        </div>
        <div data-part="name" className={s.name} />
        <div data-part="caret" className={s.caret} />
        <div data-part="meta" data-flow className={s.meta}>
          <span data-part="meta-type">Clipping</span>
          <span data-part="meta-rate">$1.80 / 1K views</span>
          <span data-part="meta-budget">$0 / $5K</span>
        </div>
        <div data-part="launch" className={s.action}>Launch campaign</div>
        <div data-part="join" className={s.action}>Join campaign</div>
        <div data-part="joined" data-flow className={`${s.action} ${s.joined}`}>
          <Check /> Joined
        </div>
      </div>

      <div data-part="rail" className={s.rail}>
        <span data-part="rail-fill" className={s.railFill} />
        <span data-part="rail-thumb" className={s.railThumb} />
      </div>
      <div data-part="cash" data-flow className={s.cash}>
        <span data-part="cash-text" />
      </div>
      {TYPES.map(({ name, Icon }) => (
        <div key={name} data-part="type" data-flow className={s.type}>
          <Icon /> {name}
        </div>
      ))}

      <div data-part="wall" className={s.wall}>
        {WALL_CLIPS.map((clip, i) => (
          <div key={i} data-part="wall-clip" className={s.wallClip} style={{ ...art(clip.art), left: clip.x, top: clip.y }}>
            <span data-part="wall-pay" className={s.pay}>${clip.paid}</span>
          </div>
        ))}
      </div>
      <div data-part="clip" className={s.clip}>
        <Clip who="man" />
        <div data-part="caption" data-flow className={s.caption}>
          {CAPTION_WORDS.map((word) => (
            <span key={word}>
              <span data-part="word">{word}</span>{" "}
            </span>
          ))}
        </div>
        <span data-part="own-pay" className={s.pay}>$86.76</span>
      </div>
      <div data-part="label" data-flow className={s.label}>
        <span data-part="label-dot" className={s.labelDot} />
        <span data-part="label-text" />
      </div>

      <div data-part="reactions" className={s.layer}>
        {REACTIONS.map((r, i) => (
          <span key={i} data-part="reaction" className={s.reaction} style={art(r.kind)} />
        ))}
      </div>
      <div data-part="views" className={`${s.number} ${s.views}`}>
        <span data-part="views-box" className={s.viewsBox} />
        <div data-flow className={s.figure}>
          Views
          <span data-part="views-text" className={s.digits} />
        </div>
      </div>
      <div data-part="earned" className={s.number}>
        <div data-flow className={s.figure}>
          Earned
          <span data-part="earned-text" className={s.digits} />
        </div>
      </div>
      <div data-part="stickers" className={s.layer}>
        {STICKERS.map((sticker, i) => (
          <span key={i} data-part="sticker" className={`${s.reaction} ${s.sticker}`} style={art(sticker.kind)} />
        ))}
        {COMMENTS.map((c) => (
          <span key={c.text} data-part="comment" className={s.comment}>{c.text}</span>
        ))}
      </div>
      <Hand part="brand" face="brand" />
      <Hand part="creator" face="creator" />
    </div>
  );
});
