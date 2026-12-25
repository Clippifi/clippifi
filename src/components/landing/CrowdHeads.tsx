import PrintedPhoto, { type Print } from "@/components/landing/texture/PrintedPhoto";

const HEADS: Print[] = [{ src: "/landing/heads-print.avif", cells: 450 }];

/** The hero crowd's heads, along the bottom edge of a yellow page. */
export default function CrowdHeads() {
  return (
    <div aria-hidden className="relative left-1/2 aspect-[1990/175] w-[max(100%,62rem)] shrink-0 -translate-x-1/2">
      <PrintedPhoto photo="/landing/crowd-heads.webp" prints={HEADS} alt="" wander reach={9} className="object-bottom" />
    </div>
  );
}
