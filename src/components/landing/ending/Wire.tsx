// The logo's own line. It is drawn twice, behind and in front of the paper; the front copy leaves out the long left side.
const LOGO = "M9.5 110.85L55.6 31C65.5 13.9 86.4 7.45 102.3 16.64C118.24 25.83 123.13 47.16 113.25 64.27L95.16 95.6C90.24 104.13 79.82 107.33 71.89 102.75C63.96 98.17 61.52 87.55 66.45 79.02L84.53 47.7";

/** The logo as a paperclip. The paper's top edge must cross it a third of the way down. */
export default function Wire({ front = false }: { front?: boolean }) {
  return (
    <svg viewBox="0 0 132 145" fill="none" strokeLinecap="round" strokeLinejoin="round" className="size-full overflow-visible">
      <clipPath id="clip-front">
        <path d="M102.5 -20H220V220H-32Z" />
      </clipPath>
      <g clipPath={front ? "url(#clip-front)" : undefined}>
        <path d={LOGO} stroke="#1f1f1e" strokeWidth="19" />
        <path d={LOGO} stroke="#383836" strokeWidth="15" />
        <path d={LOGO} stroke="#6d6d69" strokeWidth="4" transform="translate(-3 -3)" />
        <path d={LOGO} stroke="#b9b9b4" strokeWidth="1.2" transform="translate(-4 -4)" />
      </g>
    </svg>
  );
}
