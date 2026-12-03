import type { CampaignType } from "@/lib/sample-data";

// The picture on each "What creators make" card (wizard step 1): a tiny scene of the work
// itself, drawn in markup (from the user's canvas, 2026-12-02). Decorative: the card's label
// says what it is. Its tiny pixel radii are part of the picture, not UI boxes, so they sit in
// inline styles outside the shape rule (DESIGN.md → Shape).

const stage = "relative h-28 overflow-hidden rounded-thumb bg-[radial-gradient(120%_90%_at_30%_0%,#3a3934_0%,#1a1a19_65%)] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.06)]";
const phone = "relative h-[102px] w-[62px] overflow-hidden shadow-[0_6px_16px_rgb(0_0_0/0.45),inset_0_0_0_1px_rgb(255_255_255/0.08)]";

function Clipping() {
  const frames = [
    "linear-gradient(160deg,#8a6248,#2c211a)",
    "linear-gradient(160deg,#4e6a72,#1b2427)",
    "radial-gradient(70% 60% at 50% 35%,#d2a27f,#5a3d2d 70%)",
    "radial-gradient(70% 60% at 50% 35%,#b9c7c9,#3a4a4e 70%)",
    "linear-gradient(160deg,#8a6248,#2c211a)",
    "linear-gradient(160deg,#4e6a72,#1b2427)",
  ];
  return (
    <div className={stage}>
      <div className="absolute inset-x-2 top-8 h-9">
        <div className="flex h-9 gap-0.5">
          {frames.map((bg, i) => (
            <span key={i} className="flex-1" style={{ borderRadius: 2, background: bg, opacity: i === 2 || i === 3 ? 1 : 0.45 }} />
          ))}
        </div>
        <span className="absolute -inset-y-[3px] left-[32%] w-[36%] border-2 border-brand-400" style={{ borderRadius: 4 }} />
        <span className="absolute top-3 left-[calc(32%-3px)] h-3 w-1 bg-brand-400" style={{ borderRadius: 2 }} />
        <span className="absolute top-3 left-[calc(68%-1px)] h-3 w-1 bg-brand-400" style={{ borderRadius: 2 }} />
        <span className="absolute -inset-y-1.5 left-[46%] w-0.5 bg-white" style={{ borderRadius: 1 }} />
      </div>
      <span className="absolute bottom-2 left-2 flex items-center gap-[3px] bg-brand-400 px-[5px] py-[3px] text-[8px] font-bold text-[#252525]" style={{ borderRadius: 4 }}>
        <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="#252525" strokeWidth="3" strokeLinecap="round">
          <circle cx="6" cy="6" r="3" />
          <circle cx="6" cy="18" r="3" />
          <path d="M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12" />
        </svg>
        0:42
      </span>
    </div>
  );
}

function Ugc() {
  return (
    <div className={`${stage} flex items-center justify-center`}>
      <div className={phone} style={{ borderRadius: 9, background: "radial-gradient(60% 45% at 48% 34%,#e0b493 0%,#9a6b4e 40%,#3a2a20 80%,#1d1612 100%)" }}>
        <span className="absolute top-[5px] left-[5px] flex items-center gap-0.5 text-[5.5px] font-bold text-white">
          <span className="size-1 rounded-full bg-[#ff4d4d]" />
          REC
        </span>
        <span className="absolute top-[52px] left-1/2 -translate-x-1/2 bg-white px-1 py-0.5 text-[6.5px] font-bold whitespace-nowrap text-[#111]" style={{ borderRadius: 3 }}>My honest take</span>
        <div className="absolute right-1 bottom-5 flex flex-col items-center gap-[5px]">
          <svg width="9" height="9" viewBox="0 0 24 24" fill="#fff"><path d="M12 21s-7.5-4.6-9.6-9.3C.8 8 3.2 4 7 4c2.1 0 3.6 1.1 5 3 1.4-1.9 2.9-3 5-3 3.8 0 6.2 4 4.6 7.7C19.5 16.4 12 21 12 21z" /></svg>
          <svg width="9" height="9" viewBox="0 0 24 24" fill="#fff"><path d="M4 4h16v12H8l-4 4z" /></svg>
          <svg width="9" height="9" viewBox="0 0 24 24" fill="#fff"><path d="M14 4l8 8-8 8v-5c-6 0-9 2-12 6 1-7 5-11 12-12z" /></svg>
        </div>
        <div className="absolute right-4 bottom-1.5 left-[5px] flex flex-col gap-px">
          <span className="text-[6px] font-bold text-white">@maya.tries</span>
          <span className="truncate text-[5.5px] text-white/80">Day 3 using it…</span>
        </div>
      </div>
    </div>
  );
}

function Sound() {
  const bars = [8, 14, 10, 20, 16, 24, 12, 18, 22, 14, 26, 10, 18, 12, 20, 8, 16, 6];
  return (
    <div className={`${stage} flex flex-col justify-center gap-2.5 px-2.5`}>
      <div className="flex items-center gap-1.5">
        <span
          className="size-6 shrink-0 rounded-full shadow-[0_0_0_1px_rgb(255_255_255/0.14),0_3px_8px_rgb(0_0_0/0.5)]"
          style={{ background: "radial-gradient(circle,#ffe873 0 3px,#111 3.5px 5px,transparent 5.5px),repeating-radial-gradient(circle,#2e2e2c 0 1px,#191918 1px 2px)" }}
        />
        <span className="text-[8.5px] font-semibold whitespace-nowrap text-white">Original sound</span>
      </div>
      <div className="flex h-[26px] items-center gap-0.5">
        {bars.map((h, i) => (
          <span key={i} className={i < 8 ? "flex-1 bg-brand-400" : "flex-1 bg-white/35"} style={{ borderRadius: 1, height: h }} />
        ))}
      </div>
    </div>
  );
}

function Logo() {
  return (
    <div className={`${stage} flex items-center justify-center`}>
      <div className={phone} style={{ borderRadius: 9, background: "radial-gradient(70% 50% at 40% 70%,#6f8f8a 0%,#33484a 45%,#141b1d 100%)" }}>
        <span className="absolute top-1.5 right-[5px] flex items-center gap-0.5 bg-white/95 px-[3px] py-0.5 text-[5.5px] font-extrabold tracking-[0.02em] text-[#111] outline-1 outline-offset-2 outline-brand-400 outline-dashed" style={{ borderRadius: 3 }}>
          <span className="size-[5px] bg-[#252525]" style={{ borderRadius: 1.5 }} />
          LOGO
        </span>
        <div className="absolute inset-x-[5px] bottom-1.5 flex flex-col gap-px">
          <span className="text-[6px] font-bold text-white">@jayfilms</span>
          <span className="truncate text-[5.5px] text-white/80">Golden hour run</span>
        </div>
      </div>
    </div>
  );
}

export function CampaignTypeArt({ type }: { type: CampaignType }) {
  return <div aria-hidden>{type === "clipping" ? <Clipping /> : type === "ugc" ? <Ugc /> : type === "sound" ? <Sound /> : <Logo />}</div>;
}
