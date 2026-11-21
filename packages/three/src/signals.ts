/**
 * Values the DOM and the WebGL scene share. A plain mutable object: handlers write to it,
 * the scene reads it once per frame. Nothing here goes through React state.
 * All lengths are CSS pixels in the hero's own coordinate space (origin top-left).
 */
export type HeroSignals = {
  /** Pointer position, and whether a fine pointer has moved yet. */
  pointerX: number;
  pointerY: number;
  hasPointer: boolean;
  /** The color the light is tinted toward (0 to 1 per channel) and by how much (0 to 1). */
  tintR: number;
  tintG: number;
  tintB: number;
  tintAmt: number;
  /** Extra strength of each arm's gel, 0 at rest and 1 while its card is hovered. */
  gel0: number;
  gel1: number;
  gel2: number;
  /** Overall light strength. 1 at rest, lower as the hero scrolls away. */
  strength: number;
  /** Wordmark box. */
  rectX: number;
  rectY: number;
  rectW: number;
  rectH: number;
  /** Top edge of the card row, and the horizontal center and width of each card. */
  cardsY: number;
  gelX0: number;
  gelX1: number;
  gelX2: number;
  gelW: number;
  /** Bumped whenever the layout numbers above change. */
  layoutVersion: number;
};

export function createHeroSignals(): HeroSignals {
  return {
    pointerX: 0,
    pointerY: 0,
    hasPointer: false,
    tintR: 0.957,
    tintG: 0.957,
    tintB: 0.945,
    tintAmt: 0,
    gel0: 0,
    gel1: 0,
    gel2: 0,
    strength: 1,
    rectX: 0,
    rectY: 0,
    rectW: 0,
    rectH: 0,
    cardsY: 0,
    gelX0: 0,
    gelX1: 0,
    gelX2: 0,
    gelW: 1,
    layoutVersion: 0,
  };
}
