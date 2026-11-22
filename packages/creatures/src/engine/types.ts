import type { Vec3 } from "./math";

export type Arm = "labs" | "studio" | "robotics";

/**
 * The card readout's ink alpha. The prototypes' compact cards used 0.45; in the arm card it sits
 * over the creature's striated floor, where 0.45 fell to about 4:1, so it is lifted (05).
 */
export const READOUT_ALPHA = 0.62;
export type Mode = "card" | "stage";

/** A pointer position in the slot's CSS pixels, with its time in ms (performance.now). */
export type Sample = { x: number; y: number; t: number };

/** Colours read from the design tokens (packages/ui/src/tokens.css), as 0–1 RGB. */
export type Palette = {
  /** --ink: the engraving's paper-white. */
  ink: Vec3;
  /** The arm's accent: --labs, --studio or --robotics. */
  accent: Vec3;
  /** The ground an opaque engraving is drawn over: --bg-1 (the card) in card mode. */
  ground: Vec3;
  /** "r,g,b" strings for 2D canvas styles: rgba(${inkRgb},a). */
  inkRgb: string;
  accentRgb: string;
};

/** Font families for labels and readouts, resolved from --serif and --mono. */
export type Fonts = { serif: string; mono: string };

/** What a creature is given each step. */
export type Input = {
  /** Seconds to advance. Already clamped, scaled by ?ts and fixed at 1/60 under ?fixed. */
  dt: number;
  /** The slot's CSS size and the canvas device-pixel ratio (capped at 2). */
  w: number;
  h: number;
  dpr: number;
  /** The pointer over the host, or the focus/touch point while woken that way. Null when absent. */
  pointer: Sample | null;
  /** Whether a pointer (real or the focus/touch point) is present. Card mode: only while engaged. */
  inside: boolean;
  /** Smoothed pointer speed in CSS px/s (the prototypes' lerp(speed, v, 0.5) per event, decaying e^−6t). */
  speed: number;
  reduced: boolean;
  /** Card mode: hovered, focused or in its touch showing. Stage mode: always true. */
  engaged: boolean;
  mode: Mode;
};

/** Handed to a creature factory. */
export type Host = {
  el: HTMLElement;
  mode: Mode;
  palette: Palette;
  fonts: Fonts;
  /** Adds a canvas layer on top of the ones added before it, sized by the host. */
  canvas(): HTMLCanvasElement;
};

export interface Creature {
  /** False when WebGL2 or a shader is unavailable: the host gives up and the still stays. */
  readonly ok: boolean;
  /** The WebGL canvas, so the host can watch for a lost context. */
  readonly glCanvas: HTMLCanvasElement | null;
  /** Card mode: 1/60 s steps to run, without drawing, to reach the rest state before the first frame. */
  readonly primeSteps: number;
  /** The pointer moved over the host (while engaged). q is the previous sample; v the instantaneous speed. */
  move(q: Sample, p: Sample, v: number, input: Input): void;
  /** Stage mode only: a press on the slot. Never called in card mode. */
  press?(p: Sample, input: Input, pointerType: string): void;
  /** Advances the simulation by input.dt. No drawing. */
  step(input: Input): void;
  /** Draws the current state into the canvases. */
  draw(input: Input): void;
  /** True when nothing will change without new input. */
  settled(input: Input): boolean;
  /** Card mode: the input has gone; begin settling to rest (the spider abandons its walk). */
  rest(): void;
  /** Stage mode: when the loop sleeps, the next bit of ambient life and when (ms). */
  idle?(): { after: number; run(): void } | null;
  /** Stage mode: ms between frames while only ambient life is running (the octopus's 30 fps), or 0. */
  quiet?(input: Input): number;
  /** Where keyboard focus and the touch showing put the pointer, in slot CSS px. */
  focusPoint(w: number, h: number): { x: number; y: number };
  /** Frees GL resources. */
  destroy(): void;
}

export type CreatureFactory = (host: Host) => Creature;
