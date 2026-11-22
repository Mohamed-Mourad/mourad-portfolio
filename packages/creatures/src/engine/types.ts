import type { TextCaps } from "./lines";
import type { Vec3 } from "./math";

export type Arm = "labs" | "studio" | "robotics";

/**
 * The card readout's ink alpha. The prototypes' compact cards used 0.45; in the arm card it sits
 * over the creature's striated floor, where 0.45 fell to about 4:1, so it is lifted (05).
 */
export const READOUT_ALPHA = 0.62;
export type Mode = "card" | "stage";

/** A pointer position in the canvas's CSS pixels, with its time in ms (performance.now). */
export type Sample = { x: number; y: number; t: number };

export type Rect = { x: number; y: number; w: number; h: number };
export type Circle = { x: number; y: number; r: number };

/** Colours read from the design tokens (packages/ui/src/tokens.css), as 0–1 RGB. */
export type Palette = {
  /** --ink: the engraving's paper-white. */
  ink: Vec3;
  /** The arm's accent: --labs, --studio or --robotics. */
  accent: Vec3;
  /** The world's darkest value: --bg-1 (the card) in card mode. */
  ground: Vec3;
  /** "r,g,b" strings for 2D canvas styles: rgba(${inkRgb},a). */
  inkRgb: string;
  accentRgb: string;
  groundRgb: string;
};

/** Font families for labels and readouts, resolved from --serif and --mono. */
export type Fonts = { serif: string; mono: string };

/** One letter of the card's name, in canvas CSS px. */
export type Letter = Rect & { i: number; char: string };

/** Where the card's text is, in canvas CSS px (06, section 3). */
export type TextLayout = {
  /** The name's box and each of its letters. */
  name: Rect;
  letters: Letter[];
  /** The line's boxes (one per rendered line of text). */
  line: Rect[];
  /** The subdomain row: never covered. */
  host: Rect;
};

/**
 * The text governor's word to the creature each step (06, section 3). Card mode only; in stage
 * mode `layout` is null and every flag is false.
 */
export type TextInput = {
  layout: TextLayout | null;
  /** A text interaction may start now: not reduced, and 20 s have passed since the last. */
  canVisit: boolean;
  /** A visit the creature began is in progress. */
  visiting: boolean;
  /** Leave the text now: a limit is about to be passed. The creature must head back to the band. */
  mustLeave: boolean;
  /** Outside a visit, the canvas y (CSS px) the creature's body stays below: the band's top. */
  ceiling: number;
  /** Starts a visit ("perch", "scan"...). Returns false if not allowed now. */
  beginVisit(kind: string): boolean;
  /** Ends the visit (the cooldown starts). */
  endVisit(): void;
  /** Nudges letter i (clamped to 3 px and 4°); it springs back on its own. */
  nudge(i: number, dx: number, dy: number, deg: number): void;
  /** Lights letter i, 0–1, for this step (it fades when no longer lit). */
  light(i: number, amount: number): void;
};

/** What a creature is given each step. */
export type Input = {
  /** Seconds to advance (already scaled by ?ts, the roaming ease-in, and fixed under ?fixed). 0 = pose only. */
  dt: number;
  /** The canvas's CSS size (the whole card in card mode) and its device-pixel ratio (capped at 2). */
  w: number;
  h: number;
  dpr: number;
  /** The band the camera is framed in: its top in canvas CSS px and its height (240 in a card). */
  band: { top: number; h: number };
  /** The pointer over the host, or the focus point while woken that way. Null when absent. */
  pointer: Sample | null;
  /** Whether a pointer (real or the focus point) is present. Card mode: only while awake. */
  inside: boolean;
  /** Smoothed pointer speed in CSS px/s (the prototypes' lerp(speed, v, 0.5) per event, decaying e^−6t). */
  speed: number;
  reduced: boolean;
  /** Card mode: hovered or focused. Stage mode: always true. */
  engaged: boolean;
  mode: Mode;
  /** Touch sleep: settle (butterfly holds a perch, spider stands, octopus goes home). */
  settling: boolean;
  /**
   * Stop (06, changed after founder review): the visitor pressed Stop motion. The creature
   * finishes or abandons what it does and goes to the centre of its card by its own locomotion,
   * then holds its centre pose (`atCentre`). With dt = 0 (reduced motion) it is one cut there.
   */
  stop: boolean;
  /** The frame follow: the lens shift in canvas CSS px (x right, y down). Pass to bandProjection. */
  pan: { x: number; y: number };
  /** How far the frame may follow, CSS px each way: a creature never roams where it cannot be framed. */
  frame: { maxPan: { x: number; y: number }; margin: number };
  text: TextInput;
  /** The text limiter's boxes for the lines pass (06, section 1); null in stage mode. */
  caps: TextCaps | null;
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

/** Camera override for the edge script (06, section 1): each field replaces the live value. */
export type Force = {
  /** Parallax azimuth and elevation offsets, degrees (the prototypes' ±6 and ±3). */
  az?: number;
  el?: number;
  /** Camera follow targets, world units (butterfly camX/camZ, octopus camX/camY). */
  cx?: number;
  cy?: number;
  cz?: number;
  /** The frame follow's pan, CSS px (handled by the host; creatures ignore it). */
  px?: number;
  py?: number;
} | null;

/** Screen positions for the capture scenarios (scripts/review/worlds-scenarios.mjs), in band CSS px. */
export type Probe = {
  S: number;
  w: number;
  h: number;
  body: [number, number];
  [extra: string]: unknown;
};

export interface Creature {
  /** False when WebGL2 or a shader is unavailable: the host gives up and the still stays. */
  readonly ok: boolean;
  /** The WebGL canvas, so the host can watch for a lost context. */
  readonly glCanvas: HTMLCanvasElement | null;
  /** Card mode: extra 1/60 s steps after centre() before the first frame (0: the still is the centre pose). */
  readonly primeSteps: number;
  /** Snaps to the centre pose (the still, and stopped): horizontally centred on its ground, at rest. */
  centre(input: Input): void;
  /** True once a stop (input.stop) has brought it to its centre pose and nothing of it still moves. */
  atCentre(input: Input): boolean;
  /** The pointer moved over the host (while engaged). q is the previous sample; v the instantaneous speed. */
  move(q: Sample, p: Sample, v: number, input: Input): void;
  /** Stage mode only: a press. Never called in card mode. */
  press?(p: Sample, input: Input, pointerType: string): void;
  /** Advances the simulation by input.dt. dt = 0: snap to the input (reduced-motion pose) without advancing. */
  step(input: Input): void;
  /** Draws the current state into the canvases. */
  draw(input: Input): void;
  /** Touch sleep: true once the settle the host asked for (input.settling) has finished. */
  settled(input: Input): boolean;
  /** Where keyboard focus puts the pointer, in canvas CSS px, from the current state. */
  focusPoint(input: Input): { x: number; y: number };
  /**
   * Every part of the creature (body, wings at full span, legs, antennae, arm tips, what it
   * carries) as circles in canvas CSS px, as drawn with input.pan. The text governor and the
   * frame follow both use it, so it must cover all of it.
   */
  footprint(input: Input): Circle[];
  /** Capture scenarios: screen positions in band CSS px. */
  probe(input: Input): Probe | null;
  /** Edge script: camera override (null clears). */
  force(f: Force): void;
  /** Frees GL resources. */
  destroy(): void;
}

export type CreatureFactory = (host: Host) => Creature;
