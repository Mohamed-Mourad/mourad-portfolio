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
  /** When something last happened (performance.now()). The light settles when nothing has for a while. */
  activity: number;
};

// The scene registers how to wake itself here, keyed by its signals object.
const wakers = new WeakMap<HeroSignals, () => void>();

/** Called by the scene: how to ask it to draw again after it has settled. Pass null to clear. */
export function setWaker(signals: HeroSignals, wake: (() => void) | null) {
  if (wake) wakers.set(signals, wake);
  else wakers.delete(signals);
}

/** Marks activity and restarts drawing if the scene had settled. */
export function touch(signals: HeroSignals) {
  signals.activity = performance.now();
  wakers.get(signals)?.();
}

export type Rgb = [number, number, number];
export type Accents = { labs: Rgb; studio: Rgb; robotics: Rgb };

const FALLBACK: Accents = {
  labs: [0.184, 0.42, 1],
  studio: [1, 0.416, 0.302],
  robotics: [1, 0.824, 0.122],
};

/** Reads the three arm accents from the CSS tokens (--labs, --studio, --robotics), 0 to 1 per channel. */
export function readAccents(): Accents {
  const style = getComputedStyle(document.documentElement);
  const read = (name: keyof Accents): Rgb => {
    const hex = /^#([0-9a-f]{6})$/i.exec(style.getPropertyValue(`--${name}`).trim())?.[1];
    if (!hex) return FALLBACK[name];
    const value = parseInt(hex, 16);
    return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
  };
  return { labs: read("labs"), studio: read("studio"), robotics: read("robotics") };
}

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
    activity: 0,
  };
}
