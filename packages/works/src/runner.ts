/*
  The card controller: one works band per arm card, all driven by one shared animation loop.
  Running rules (09-the-works.md, section 8; prompt 10, section 4.4):
  - A card plays while its band is at least 20% in view. It pauses off screen and in a hidden
    tab, and resumes where it was: scene time advances only while it plays.
  - Cards not hovered draw at 30 fps, the hovered card at 60. Time runs at the real rate.
  - The first time a card is in view, the light falls into the band before its loop starts
    (the entrance, section 4.3). It never replays.
  - Stop motion: each card joins @mourad/render/motion; it settles the short way round its loop to
    its key beat over 0.8 s on --ease-out, then draws nothing more. Play continues from there.
  - Reduced motion: the key beat, drawn once, and again on resize. No entrance.
  - A card that misses the frame budget for 2 s straight falls back to its still and stops,
    without telling the visitor.
  The shared loop requests frames only while some card is entering, playing or settling in view;
  at rest it requests none.
*/
import { parseColor, readFonts, type MotionParticipant, type MotionWish } from "@mourad/render";
import { BAND_H, Band2D, type Entrance, type WorksPalette, type WorksScene } from "./band";
import type { V2 } from "./camera";
import { PHASE, SCENES, type WorksArm } from "./scenes";

export type MotionApi = {
  joinMotion(p: MotionParticipant): () => void;
  motionChanged(): void;
};

export type MountOptions = {
  /** The wordmark's letter-stem gradient (WORDMARK_STEMS), for the entrance's columns. */
  stems: string;
  /** The wordmark element, whose live box places the columns. */
  wordmark: Element | null;
  /** Called once if the card gives up (no WebGL2, a lost context, or the budget missed): the still shows. */
  onFail?: (reason: string) => void;
};

export type WorksHandle = { destroy(): void };

/** Per-card frame budget, main thread (prompt 10, section 4.5), and how long a miss may last. */
const BUDGET_MS = 4;
const BUDGET_WINDOW_S = 2;
const SETTLE_S = 0.8;
const ENTRANCE = { fall: 0.6, reveal: [0.4, 1.4], fade: [1.2, 1.8], head: 36 } as const;
const IN_VIEW = 0.2;

type Card = {
  arm: WorksArm;
  scene: WorksScene;
  host: HTMLElement;
  card: HTMLElement;
  band: Band2D;
  opts: MountOptions;
  t: number;
  visible: boolean;
  hover: boolean;
  acc: number;
  stopped: boolean;
  settle: { from: number; d: number; k: number } | null;
  entrance: number | null; // seconds into the entrance, or null when not entering
  entered: boolean;
  dirty: boolean;
  live: boolean;
  failed: boolean;
  samples: Array<[at: number, ms: number]>;
  columns: V2[];
  unjoin: () => void;
  cleanup: Array<() => void>;
};

const cards = new Set<Card>();
let raf = 0;
let last = 0;
let reduce: MediaQueryList | null = null;
let ease: (x: number) => number = cubicOut;
let motionApi: MotionApi | null = null;

function cubicOut(x: number) {
  return 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
}

/** A cubic-bézier easing from a CSS `cubic-bezier(a, b, c, d)` value (the --ease-out token). */
export function bezier(css: string): ((x: number) => number) | null {
  const m = css.match(/cubic-bezier\(([^)]+)\)/);
  if (!m?.[1]) return null;
  // a missing value reads NaN, which the finite check below turns away
  const [x1 = NaN, y1 = NaN, x2 = NaN, y2 = NaN] = m[1].split(",").map(Number);
  if ([x1, y1, x2, y2].some((v) => !Number.isFinite(v))) return null;
  const at = (a: number, b: number, s: number) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0, hi = 1, s = x;
    for (let i = 0; i < 24; i++) {
      s = (lo + hi) / 2;
      if (at(x1, x2, s) < x) lo = s;
      else hi = s;
    }
    return at(y1, y2, s);
  };
}

const wrap = (t: number, L: number) => ((t % L) + L) % L;
const wrapDelta = (a: number, b: number, L: number) => {
  let d = (((b - a) % L) + L) % L;
  if (d > L / 2) d -= L;
  return d;
};

function palette(card: HTMLElement, arm: WorksArm): WorksPalette {
  const css = getComputedStyle(card);
  return {
    paper: parseColor(css.getPropertyValue("--paper"), [0.957, 0.957, 0.945]),
    bg: parseColor(css.getPropertyValue("--bg-1"), [0.071, 0.071, 0.071]),
    accent: parseColor(css.getPropertyValue(`--${arm}`), [1, 1, 1]),
    period: parseFloat(css.getPropertyValue("--bar-period")) || 4,
    mono: readFonts(card).mono,
  };
}

/** The letter-stem columns that cross this band, in its scene units (x from the band's centre). */
export function stemColumns(stems: string, wordmark: DOMRect, band: DOMRect): V2[] {
  const pcts = [...stems.matchAll(/(transparent|#000)\s+([\d.]+)%/g)].map((m) => [m[1] === "#000" ? 1 : 0, parseFloat(m[2]!)] as const);
  const cols: V2[] = [];
  for (let i = 0; i + 3 < pcts.length; i++) {
    const [a, b, c, d] = [pcts[i]!, pcts[i + 1]!, pcts[i + 2]!, pcts[i + 3]!];
    if (a[0] === 0 && b[0] === 1 && c[0] === 1 && d[0] === 0) {
      // the column's edge at half its feather, as the eye reads it
      const x0 = wordmark.left + (((a[1] + b[1]) / 2) * wordmark.width) / 100;
      const x1 = wordmark.left + (((c[1] + d[1]) / 2) * wordmark.width) / 100;
      const half = band.width / 2;
      const s0 = x0 - band.left - half, s1 = x1 - band.left - half;
      if (s1 > -half && s0 < half) cols.push([Math.max(-half, s0), Math.min(half, s1)]);
      i += 2;
    }
  }
  return cols.length ? cols : [[-2, 2]];
}

function dprOf() {
  return Math.min(2, window.devicePixelRatio || 1);
}

function draw(c: Card, t: number, entrance: Entrance | null = null) {
  const W = c.host.clientWidth;
  if (W <= 0) return;
  const t0 = performance.now();
  c.band.draw(c.scene, wrap(t, c.scene.loop), W, entrance);
  const ms = performance.now() - t0;
  if (c.band.lost) return fail(c, "context lost");
  if (!c.live) {
    // the canvas has a frame: the still steps aside in the same frame
    c.live = true;
    c.host.setAttribute("data-works-live", "");
  }
  c.dirty = false;
  if (reduce?.matches || c.stopped) return;
  // the budget: a 2 s run of frames whose median misses it puts the still back
  const now = t0 / 1000;
  c.samples.push([now, ms]);
  while (c.samples.length && now - c.samples[0]![0] > BUDGET_WINDOW_S) c.samples.shift();
  if (c.samples.length > 20 && now - c.samples[0]![0] > BUDGET_WINDOW_S * 0.95) {
    const sorted = c.samples.map((s) => s[1]).sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)]!;
    if (median > BUDGET_MS) fail(c, `over budget: median ${median.toFixed(1)} ms`);
  }
}

function fail(c: Card, reason: string) {
  if (c.failed) return;
  c.failed = true;
  c.host.setAttribute("data-works-failed", reason);
  c.host.removeAttribute("data-works-live");
  c.opts.onFail?.(reason);
  teardown(c);
}

function entranceFrame(c: Card, s: number): Entrance {
  const fall = ease(Math.min(1, s / ENTRANCE.fall));
  const r = ease(Math.min(1, Math.max(0, (s - ENTRANCE.reveal[0]) / (ENTRANCE.reveal[1] - ENTRANCE.reveal[0]))));
  const fade = Math.min(1, Math.max(0, (s - ENTRANCE.fade[0]) / (ENTRANCE.fade[1] - ENTRANCE.fade[0])));
  const W = c.host.clientWidth;
  return { columns: c.columns, front: fall * (BAND_H + ENTRANCE.head), light: 1 - fade, reveal: r * W };
}

function measureColumns(c: Card) {
  const wm = c.opts.wordmark?.getBoundingClientRect();
  c.columns = wm ? stemColumns(c.opts.stems, wm, c.host.getBoundingClientRect()) : [[-2, 2]];
}

/** Advances one card by dt seconds; returns whether it wants another frame. */
function step(c: Card, dt: number): boolean {
  if (c.failed) return false;
  const L = c.scene.loop;
  if (reduce?.matches) {
    if (c.dirty) draw(c, c.scene.key);
    return false;
  }
  if (!c.visible || document.hidden) return false;
  if (c.stopped) {
    if (c.entrance !== null) {
      // stopping cuts the entrance short: the key beat is drawn without it
      c.entrance = null;
      c.entered = true;
    }
    if (!c.settle) c.settle = { from: c.t, d: wrapDelta(c.t, c.scene.key, L), k: 0 };
    if (c.settle.k >= 1) {
      if (c.dirty) draw(c, c.t);
      return false;
    }
    c.settle.k = Math.min(1, c.settle.k + dt / SETTLE_S);
    c.t = c.settle.from + c.settle.d * ease(c.settle.k);
    draw(c, c.t);
    if (c.settle.k >= 1) {
      c.t = c.scene.key;
      motionApi?.motionChanged();
    }
    return c.settle.k < 1;
  }
  c.settle = null;
  if (!c.entered) {
    if (c.entrance === null) {
      c.entrance = 0;
      measureColumns(c);
    } else c.entrance += dt;
    if (c.entrance >= ENTRANCE.fade[1]) {
      c.entrance = null;
      c.entered = true;
    } else {
      draw(c, c.t, entranceFrame(c, c.entrance));
      return true;
    }
  }
  c.t += dt;
  c.acc += dt;
  // 30 fps unhovered, 60 hovered, whatever the display's refresh rate (120 Hz screens included)
  if (!c.dirty && c.acc < (c.hover ? 1 / 60 : 1 / 30) - 1e-4) return true;
  c.acc = 0;
  draw(c, c.t);
  return true;
}

function tick(ts: number) {
  raf = 0;
  const dt = Math.min(0.1, Math.max(0, (ts - last) / 1000));
  last = ts;
  let more = false;
  for (const c of cards) if (step(c, dt)) more = true;
  if (more) raf = requestAnimationFrame(tick);
}

/** Asks for a frame if anything may need one. */
function wake() {
  if (raf) return;
  last = performance.now();
  raf = requestAnimationFrame(tick);
}

function teardown(c: Card) {
  cards.delete(c);
  for (const f of c.cleanup) f();
  c.cleanup = [];
  c.unjoin();
  c.band.dispose();
  c.band.canvas.remove();
  c.band.overlay.remove();
}

/**
 * Mounts the works into one arm card. `card` is the card's link (it holds `[data-works-band]`).
 * Throws if WebGL2 is missing; the caller leaves the still in place.
 */
export async function mountWorks(card: HTMLElement, arm: WorksArm, motion: MotionApi, opts: MountOptions): Promise<WorksHandle> {
  motionApi = motion;
  const host = card.querySelector<HTMLElement>("[data-works-band]");
  if (!host) throw new Error("no works band");
  if (!reduce) {
    reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const e = bezier(getComputedStyle(document.documentElement).getPropertyValue("--ease-out"));
    if (e) ease = e;
  }
  const canvas = document.createElement("canvas");
  const overlay = document.createElement("canvas");
  for (const cv of [canvas, overlay]) {
    cv.setAttribute("aria-hidden", "true");
    cv.dataset.worksCanvas = "";
    host.append(cv);
  }
  let band: Band2D;
  try {
    band = new Band2D(canvas, overlay, palette(card, arm), { dpr: dprOf() });
    await Promise.all([band.ready(), document.fonts.ready]);
  } catch (err) {
    canvas.remove();
    overlay.remove();
    host.setAttribute("data-works-failed", "");
    throw err;
  }
  band.setPalette(palette(card, arm)); // again, now the fonts are in
  const c: Card = {
    arm,
    scene: SCENES[arm],
    host,
    card,
    band,
    opts,
    t: PHASE[arm],
    visible: false,
    hover: false,
    acc: 0,
    stopped: false,
    settle: null,
    entrance: null,
    entered: false,
    dirty: true,
    live: false,
    failed: false,
    samples: [],
    columns: [],
    unjoin: () => {},
    cleanup: [],
  };
  cards.add(c);

  const item = card.closest("li") ?? card;
  const enter = () => {
    c.hover = true;
    wake();
  };
  const leave = () => (c.hover = false);
  item.addEventListener("pointerenter", enter);
  item.addEventListener("pointerleave", leave);
  const io = new IntersectionObserver(
    (es) => {
      for (const e of es) c.visible = e.isIntersecting && e.intersectionRatio >= IN_VIEW - 1e-3;
      if (c.visible) {
        c.dirty = c.dirty || !c.live;
        wake();
      }
    },
    { threshold: [0, IN_VIEW] },
  );
  io.observe(host);
  let lastW = host.clientWidth;
  const ro = new ResizeObserver(() => {
    const W = host.clientWidth;
    const pal = palette(card, arm);
    const d = dprOf();
    if (d !== band.opts.dpr) (band.opts as { dpr: number }).dpr = d;
    if (pal.period !== band.palette.period || W !== lastW) band.setPalette(pal);
    lastW = W;
    if (c.entrance !== null) measureColumns(c);
    c.dirty = true;
    wake();
  });
  ro.observe(host);
  const onVis = () => {
    if (!document.hidden) wake();
  };
  document.addEventListener("visibilitychange", onVis);
  const onReduce = () => {
    c.dirty = true;
    wake();
  };
  reduce.addEventListener("change", onReduce);
  c.cleanup.push(() => {
    item.removeEventListener("pointerenter", enter);
    item.removeEventListener("pointerleave", leave);
    io.disconnect();
    ro.disconnect();
    document.removeEventListener("visibilitychange", onVis);
    reduce?.removeEventListener("change", onReduce);
  });

  const participant: MotionParticipant = {
    apply(wish: MotionWish) {
      const stop = wish === "stopped";
      if (stop === c.stopped) return;
      c.stopped = stop;
      if (!stop) {
        c.settle = null;
        c.samples = [];
      } else if (!c.live || !c.visible || document.hidden) {
        // never drawn yet, or not in view: go straight to the key beat (no entrance, no settle to watch)
        c.t = c.scene.key;
        c.entered = true;
        c.settle = { from: c.t, d: 0, k: 1 };
        c.dirty = true;
      }
      wake();
    },
    stopping() {
      return c.stopped && !!c.settle && c.settle.k < 1 && c.visible && !document.hidden;
    },
  };
  c.unjoin = motion.joinMotion(participant);
  wake();

  return {
    destroy() {
      if (!c.failed) teardown(c);
    },
  };
}

/** For captures and tests (development and the review scripts only): drive the cards by hand. */
export const worksDebug = {
  cards: () => [...cards].map((c) => ({ arm: c.arm, t: c.t, loop: c.scene.loop, key: c.scene.key, live: c.live, failed: c.failed, entered: c.entered })),
  /** Draws every card at its own time t (or the given map), skipping the entrance. */
  render(times?: Partial<Record<WorksArm, number>>) {
    for (const c of cards) {
      c.entered = true;
      c.entrance = null;
      if (times?.[c.arm] !== undefined) c.t = times[c.arm] as number;
      draw(c, c.t);
    }
  },
  composite(arm: WorksArm): HTMLCanvasElement | null {
    for (const c of cards) if (c.arm === arm) return c.band.composite();
    return null;
  },
};
