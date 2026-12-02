import { Squircle as SquircleBase } from "@squircle-js/react";

/** Apple-style continuous corners: 60% smoothing (DESIGN.md → Shape, G2 corners). */
export const SQUIRCLE_SMOOTHING = 0.6;

/**
 * Pixel-exact G2 corners in every browser, for small fixed brand surfaces (icon tiles).
 * It clips with clip-path: never give the clipped element a box-shadow or ring (it gets cut);
 * wrap it and put `filter: drop-shadow(...)` on the wrapper instead. Everything else gets
 * G2 corners from CSS (the radius tokens in globals.css), which keeps shadows and focus rings.
 */
export function Squircle({
  radius,
  defaultSize,
  ...props
}: Omit<React.ComponentProps<typeof SquircleBase>, "cornerRadius" | "cornerSmoothing" | "defaultWidth" | "defaultHeight"> & {
  radius: number;
  /** The size in px before it's measured, so the server draws the right shape. */
  defaultSize?: number;
}) {
  return (
    <SquircleBase
      cornerRadius={radius}
      cornerSmoothing={SQUIRCLE_SMOOTHING}
      defaultWidth={defaultSize}
      defaultHeight={defaultSize}
      {...props}
    />
  );
}
