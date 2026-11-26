import type { Vec3 } from "./math";

/** A pointer position in a canvas's CSS pixels, with its time in ms (performance.now). */
export type Sample = { x: number; y: number; t: number };

export type Rect = { x: number; y: number; w: number; h: number };
export type Circle = { x: number; y: number; r: number };

/** Colours read from the design tokens (packages/ui/src/tokens.css), as 0–1 RGB. */
export type Palette = {
  /** --ink: the engraving's paper-white. */
  ink: Vec3;
  /** An accent token, such as --labs, --studio or --robotics. */
  accent: Vec3;
  /** The darkest value: the surface the canvas sits on (--bg-1 for a card). */
  ground: Vec3;
  /** "r,g,b" strings for 2D canvas styles: rgba(${inkRgb},a). */
  inkRgb: string;
  accentRgb: string;
  groundRgb: string;
};

/** Font families for labels drawn into a canvas, resolved from --serif and --mono. */
export type Fonts = { serif: string; mono: string };

/** A canvas's size in CSS px and its device-pixel ratio (capped). */
export type Size = { w: number; h: number; dpr: number };
