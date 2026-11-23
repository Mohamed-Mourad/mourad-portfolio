/*
  Specimen: the host every creature runs in. It owns the canvases and their device-pixel ratio
  (capped at 2), resizing, the band the camera is framed in, the run policy (awake, roaming at
  30 fps, paused off screen, asleep on touch), pointer input, reduced motion and the text
  governor. The creature owns only its simulation and its drawing.
  Spec: docs/design/morad-com/06-creature-worlds.md, sections 1–5 and 7.
*/
import { programsReady } from "./gl";
import type { TextCaps } from "./lines";
import { clamp, lerp, smooth } from "./math";
import { TextGovernor } from "./text";
import type { Creature, CreatureFactory, Fonts, Force, Input, Mode, Palette, Sample, TextInput } from "./types";

const params = typeof location === "undefined" ? new URLSearchParams() : new URLSearchParams(location.search);
/** Test hook: one 1/60 s step per display frame, so captures on slow renderers show true speed. */
export const FIXED = params.has("fixed");
/** Test hook: time scale. */
export const TS = Number(params.get("ts")) || 1;
/** Test hook: extra seconds of warm-up before the first frame (on top of the still's own). */
export const WARM = Number(params.get("warm")) || 0;
/** Build hook (scripts/creature-stills.mjs): keep drawing the first frame's state; never advance. */
const HOLD = params.has("hold");

/** Roaming draws a frame only when this long has passed since the last (30 fps). */
const ROAM_MS = 31;
/** A card runs when at least this much of it is in view: fine pointer, touch. */
const VIEW_FINE = 0.2;
const VIEW_TOUCH = 0.6;
/** Touch: with no scroll or touch for this long, the creature settles and sleeps. */
const TOUCH_IDLE_MS = 20000;
/** A settle ends within this long however it is going (s). */
const SETTLE_CAP = 6;
/** After the swap, roaming eases in over this long (s). */
const EASE_IN = 1.0;
const PRIME_SLICE_MS = 6;
/** Frame follow (06, after founder review): the creature keeps this far from the card's edges in normal motion. */
const MARGIN = 12;
/** How far the frame may follow each way, CSS px. Each world's overscan covers it. */
const MAX_PAN = { x: 140, y: 48 };
/** The follow is a critically damped spring at this rate (rad/s). */
const PAN_OMEGA = 3.5;
/** Stop: a creature that has not reached its centre by then is cut there (it never should). */
const STOP_CAP = 8;

export type Motion = "playing" | "stopping" | "stopped";
export type FrameLog = { frames: number; maxOver: number; nearFrames: number };

export type SpecimenOptions = {
  mode: Mode;
  /** The element whose pointer drives the creature: the card in card mode. Defaults to `el`. */
  host?: HTMLElement;
  /** The band the camera is framed in (the card's creature slot). Defaults to the whole canvas. */
  band?: HTMLElement;
  /** Called once, on the frame the canvas is first shown. */
  onReady?: () => void;
  /** Called if WebGL2 is unavailable or the context is lost. The canvases are removed. */
  onFail?: () => void;
};

export type Stats = { frames: number; ms: number[]; running: boolean; state: string; primeMs: number };

type Bounds = { l: number; t: number; r: number; b: number };
const boundsOf = (cs: ReadonlyArray<{ x: number; y: number; r: number }>): Bounds | null => {
  if (!cs.length) return null;
  let l = Infinity;
  let t = Infinity;
  let r = -Infinity;
  let b = -Infinity;
  for (const c of cs) {
    l = Math.min(l, c.x - c.r);
    t = Math.min(t, c.y - c.r);
    r = Math.max(r, c.x + c.r);
    b = Math.max(b, c.y + c.r);
  }
  return { l, t, r, b };
};

function parseColor(value: string, fallback: [number, number, number]): [number, number, number] {
  const v = value.trim();
  if (/^#[0-9a-f]{6}$/i.test(v)) return [1, 3, 5].map((i) => parseInt(v.substring(i, i + 2), 16) / 255) as [number, number, number];
  const m = v.match(/rgba?\(([^)]+)\)/);
  if (m?.[1]) {
    const [r = 0, g = 0, b = 0, a = 1] = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    if (a > 0) return [r / 255, g / 255, b / 255];
  }
  return fallback;
}

const rgb = (c: readonly number[]) => c.map((x) => Math.round(x * 255)).join(",");

/** Reads the creature's colours from the tokens on (or inherited by) the element. */
export function readPalette(el: HTMLElement, accentVar: string, mode: Mode): Palette {
  const css = getComputedStyle(el);
  const ink = parseColor(css.getPropertyValue("--ink"), [0.925, 0.922, 0.902]);
  const accent = parseColor(css.getPropertyValue(accentVar), [1, 1, 1]);
  const own = parseColor(css.backgroundColor, [-1, -1, -1]);
  const ground =
    mode === "card"
      ? parseColor(css.getPropertyValue("--bg-1"), [0.071, 0.071, 0.071])
      : own[0] >= 0
        ? own
        : parseColor(css.getPropertyValue("--bg-0"), [0.047, 0.047, 0.051]);
  return { ink, accent, ground, inkRgb: rgb(ink), accentRgb: rgb(accent), groundRgb: rgb(ground) };
}

/** The app's self-hosted families, from --serif and --mono (never a font CDN). */
export function readFonts(el: HTMLElement): Fonts {
  const css = getComputedStyle(el);
  return {
    serif: css.getPropertyValue("--serif").trim() || "Georgia, serif",
    mono: css.getPropertyValue("--mono").trim() || "ui-monospace, monospace",
  };
}

const noop = () => undefined;
const STAGE_TEXT: TextInput = {
  layout: null,
  canVisit: false,
  visiting: false,
  mustLeave: false,
  ceiling: -Infinity,
  beginVisit: () => false,
  endVisit: noop,
  nudge: noop,
  light: noop,
};

export class Specimen {
  readonly el: HTMLElement;
  readonly mode: Mode;
  readonly layer: HTMLDivElement;
  creature: Creature | null = null;
  readonly text: TextGovernor | null;
  private canvases: HTMLCanvasElement[] = [];
  private hostEl: HTMLElement;
  private bandEl: HTMLElement | null;
  private opts: SpecimenOptions;
  private reduceQ = matchMedia("(prefers-reduced-motion: reduce)");
  private fineQ = matchMedia("(hover: hover) and (pointer: fine)");
  private reduced = this.reduceQ.matches;
  private ratio = 1;
  private running = false;
  private frameId = 0;
  private timer = 0;
  private last = 0;
  private lastDrawn = 0;
  private rafs = 0;
  private shown = false;
  private failed = false;
  private destroyed = false;
  private dpr = 1;
  private w = 1;
  private h = 1;
  private bandTop = 0;
  private bandH = 1;
  // pointer
  private real: Sample | null = null;
  private realInside = false;
  private synthetic: Sample | null = null;
  private speed = 0;
  // run policy
  private engaged: boolean;
  private ease = 0;
  private settling = false;
  private settleT = 0;
  private asleep = false;
  private lastActivity = 0;
  // frame follow and stop
  private pan = { x: 0, y: 0 };
  private forcedPan: { x: number; y: number } | null = null;
  /** The creature's footprint bounds at the last frame, and the pan (review scripts). */
  lastBounds: Bounds | null = null;
  private centreFix() {
    return this.mode === "card" ? Math.floor(this.w / 2) - this.w / 2 : 0;
  }
  get panNow() {
    return { ...this.pan };
  }
  private panV = { x: 0, y: 0 };
  private lastCentre: { x: number; y: number } | null = null;
  private motionState: Motion = "playing";
  private stopT = 0;
  private onMotion: ((m: Motion) => void) | null = null;
  readonly frameLog: FrameLog = { frames: 0, maxOver: 0, nearFrames: 0 };
  private cleanups: Array<() => void> = [];
  readonly stats: Stats = { frames: 0, ms: [], running: false, state: "still", primeMs: 0 };

  constructor(el: HTMLElement, opts: SpecimenOptions) {
    this.el = el;
    this.mode = opts.mode;
    this.opts = opts;
    this.hostEl = opts.host ?? el;
    this.bandEl = opts.band ?? null;
    this.engaged = opts.mode === "stage";
    this.text = opts.mode === "card" ? new TextGovernor(this.hostEl, el) : null;
    this.layer = document.createElement("div");
    this.layer.setAttribute("aria-hidden", "true");
    // Hidden until the first frame is drawn: until then the still is what shows.
    this.layer.style.cssText = "position:absolute;inset:0;pointer-events:none;visibility:hidden";
    el.append(this.layer);
  }

  private get fine() {
    return this.fineQ.matches;
  }

  /** Builds the creature, primes it to the still's state and draws its first frame. Resolves false if it cannot run. */
  async start(factory: CreatureFactory, palette: Palette, fonts: Fonts): Promise<boolean> {
    const host = { el: this.el, mode: this.mode, palette, fonts, canvas: () => this.addCanvas() };
    this.measure();
    try {
      this.creature = factory(host);
    } catch (error) {
      console.error(error);
      this.creature = null;
    }
    const creature = this.creature;
    if (!creature || !creature.ok) {
      this.fail();
      return false;
    }
    this.resize();
    // The still is the centre pose (06, after founder review): be in it before anything can draw.
    if (this.mode === "card") creature.centre(this.input(0));
    const glCanvas = creature.glCanvas;
    if (glCanvas) {
      const lost = (event: Event) => {
        event.preventDefault();
        this.fail();
      };
      glCanvas.addEventListener("webglcontextlost", lost);
      this.cleanups.push(() => glCanvas.removeEventListener("webglcontextlost", lost));
    }
    this.listen();
    // Shaders compile in parallel while the page goes on; nothing waits on the driver (06, budgets).
    const gl = glCanvas?.getContext("webgl2") ?? null;
    if (gl) {
      try {
        await programsReady(gl);
      } catch (error) {
        console.error(error);
        this.fail();
        return false;
      }
    }
    // Labels and readouts are drawn in the app's fonts: wait for them before the first frame.
    try {
      await Promise.all([document.fonts.load(`10px ${fonts.mono}`), document.fonts.load(`italic 17px ${fonts.serif}`)]);
    } catch {
      /* a missing face falls back; drawing goes ahead */
    }
    this.text?.measure();
    const began = performance.now();
    // The still is the centre pose (06, after founder review): mount in it exactly.
    if (this.mode === "card") creature.centre(this.input(0));
    await this.prime(creature, creature.primeSteps + Math.round(WARM * 60));
    this.stats.primeMs = performance.now() - began;
    this.text?.resetLog();
    if (this.destroyed || this.failed) return false;
    this.lastActivity = performance.now();
    if (this.mode === "card" && (this.reduced || this.motionState !== "playing")) this.redraw();
    else this.kick();
    return true;
  }

  /** The simulation runs forward from its seed without drawing, in small slices (06, section 7). */
  private async prime(creature: Creature, steps: number) {
    let left = steps;
    while (left > 0 && !this.destroyed) {
      const began = performance.now();
      while (left > 0 && performance.now() - began < PRIME_SLICE_MS) {
        const input = this.input(1 / 60);
        creature.step(input);
        this.text?.frame(input.dt, creature.footprint(input));
        left -= 1;
      }
      if (left > 0) await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }

  private addCanvas() {
    const c = document.createElement("canvas");
    c.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    this.layer.append(c);
    this.canvases.push(c);
    return c;
  }

  private measure() {
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = Math.max(1, this.el.clientWidth);
    this.h = Math.max(1, this.el.clientHeight);
    if (this.bandEl) {
      const a = this.el.getBoundingClientRect();
      const b = this.bandEl.getBoundingClientRect();
      this.bandH = Math.max(1, b.height);
      this.bandTop = this.h - this.bandH;
      // The band sits at the canvas foot (it bleeds to the card's bottom edge); measured, not assumed.
      if (Math.abs(b.bottom - a.bottom) > 1) this.bandTop = b.top - a.top;
    } else {
      this.bandTop = 0;
      this.bandH = this.h;
    }
  }

  private resize() {
    this.measure();
    for (const c of this.canvases) {
      c.width = Math.max(1, Math.round(this.w * this.dpr));
      c.height = Math.max(1, Math.round(this.h * this.dpr));
    }
    this.text?.measure();
  }

  private pos(e: PointerEvent): Sample {
    const r = this.el.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, t: e.timeStamp || performance.now() };
  }

  private listen() {
    const on = <K extends keyof HTMLElementEventMap>(target: EventTarget, type: K, fn: (e: HTMLElementEventMap[K]) => void, opts?: AddEventListenerOptions) => {
      target.addEventListener(type, fn as EventListener, opts);
      this.cleanups.push(() => target.removeEventListener(type, fn as EventListener, opts));
    };
    // Card mode follows a fine pointer only: on touch the card has no input (06, section 4).
    const counts = (e: PointerEvent) => this.mode === "stage" || e.pointerType !== "touch";
    on(this.hostEl, "pointerenter", (e) => {
      if (!counts(e)) return;
      this.realInside = true;
      this.real = this.pos(e);
      if (this.engaged) this.kick();
    });
    on(
      this.hostEl,
      "pointermove",
      (e) => {
        if (!counts(e)) return;
        const p = this.pos(e);
        const q = this.real;
        if (q && this.realInside && this.engaged && !this.reduced && this.creature) {
          const dt = Math.max(4, p.t - q.t) / 1000;
          const v = Math.hypot(p.x - q.x, p.y - q.y) / dt;
          this.speed = lerp(this.speed, v, 0.5);
          this.creature.move(q, p, v, this.input(0));
        }
        this.real = p;
        this.realInside = true;
        if (this.engaged) this.kick();
      },
      { passive: true },
    );
    on(this.hostEl, "pointerleave", (e) => {
      if (!counts(e)) return;
      this.realInside = false;
      if (this.engaged) this.kick();
    });
    // Presses exist only on the stage. In a card every click is the link's.
    if (this.mode === "stage")
      on(this.el, "pointerdown", (e) => {
        const p = this.pos(e);
        this.real = p;
        this.realInside = true;
        this.creature?.press?.(p, this.input(0), e.pointerType);
        this.kick();
      });
    // Touch: a scroll or touch anywhere on the page is someone looking (06, section 2).
    const activity = () => {
      this.lastActivity = performance.now();
      if (this.asleep || this.settling) {
        this.asleep = false;
        this.settling = false;
        this.kick();
      }
    };
    for (const type of ["scroll", "touchstart", "pointerdown", "wheel", "keydown"] as const) on(window as unknown as HTMLElement, type as "scroll", activity, { passive: true });
    const resize = new ResizeObserver(() => {
      this.resize();
      if (this.mode === "card" && (this.reduced || this.motionState === "stopped")) this.redraw();
      else this.kick();
    });
    resize.observe(this.el);
    this.cleanups.push(() => resize.disconnect());
    const seen = new IntersectionObserver(
      ([entry]) => {
        this.ratio = entry?.isIntersecting ? entry.intersectionRatio : 0;
        this.kick();
      },
      { threshold: [0, 0.05, VIEW_FINE, 0.4, VIEW_TOUCH, 0.8, 1] },
    );
    seen.observe(this.el);
    this.cleanups.push(() => seen.disconnect());
    const onVisible = () => this.kick();
    document.addEventListener("visibilitychange", onVisible);
    this.cleanups.push(() => document.removeEventListener("visibilitychange", onVisible));
    const onReduce = () => {
      this.reduced = this.reduceQ.matches;
      if (this.reduced) this.text?.reset();
      if (this.reduced && this.mode === "card") this.drawOnce();
      else this.kick();
    };
    this.reduceQ.addEventListener("change", onReduce);
    this.cleanups.push(() => this.reduceQ.removeEventListener("change", onReduce));
    const onFonts = () => this.text?.measure();
    document.fonts.addEventListener("loadingdone", onFonts);
    this.cleanups.push(() => document.fonts.removeEventListener("loadingdone", onFonts));
  }

  private pointer(): { pointer: Sample | null; inside: boolean } {
    if (!this.engaged || this.motionState !== "playing") return { pointer: null, inside: false };
    if (this.realInside && this.real) return { pointer: this.real, inside: true };
    if (this.synthetic) return { pointer: this.synthetic, inside: true };
    return { pointer: this.real, inside: false };
  }

  /** The text limiter's boxes in device px (GL convention), for the lines pass. */
  private caps(): TextCaps | null {
    const boxes = this.text?.capBoxes() ?? [];
    if (!boxes.length) return null;
    const d = this.dpr;
    const H = Math.round(this.h * d);
    const pad = 4;
    const out = new Float32Array(12);
    const caps = new Float32Array(3);
    boxes.slice(0, 3).forEach(({ r, cap }, i) => {
      out.set([(r.x - pad) * d, H - (r.y + r.h + pad) * d, (r.x + r.w + pad) * d, H - (r.y - pad) * d], i * 4);
      caps[i] = cap;
    });
    return { boxes: out, caps, count: Math.min(3, boxes.length), soft: 8 * d };
  }

  private input(dt: number): Input {
    const { pointer, inside } = this.pointer();
    return {
      dt,
      w: this.w,
      h: this.h,
      dpr: this.dpr,
      band: { top: this.bandTop, h: this.bandH },
      pointer,
      inside,
      speed: this.speed,
      reduced: this.reduced,
      engaged: this.engaged,
      mode: this.mode,
      settling: this.settling,
      stop: this.motionState !== "playing",
      // On an odd-width card the picture is centred on a whole CSS px (rounded down), as the still is.
      pan: { x: this.pan.x + this.centreFix(), y: this.pan.y },
      frame: { maxPan: MAX_PAN, margin: MARGIN },
      text: this.text ? this.text.input(this.bandTop, this.reduced) : STAGE_TEXT,
      caps: this.caps(),
    };
  }

  /** Card mode: Awake. `origin` (canvas CSS px) holds the pointer there; omit for the real pointer. */
  wake(origin?: { x: number; y: number }) {
    // Stopped or stopping: nothing moves, hover and focus included (the grid still answers).
    if (this.destroyed || this.motionState !== "playing") return;
    this.engaged = true;
    this.synthetic = origin ? { x: origin.x, y: origin.y, t: performance.now() } : null;
    this.lastActivity = performance.now();
    this.asleep = false;
    this.settling = false;
    if (this.reduced && this.mode === "card") this.drawOnce();
    else this.kick();
  }

  /** Card mode: the input has gone; back to Roaming. */
  rest() {
    if (this.destroyed || this.mode === "stage") return;
    this.engaged = false;
    this.synthetic = null;
    if (this.motionState !== "playing") return;
    if (this.reduced) this.drawOnce();
    else this.kick();
  }

  get awake() {
    return this.engaged;
  }

  get motion(): Motion {
    return this.motionState;
  }

  /** Called whenever this creature's motion state changes (the page's control aggregates them). */
  watchMotion(fn: ((m: Motion) => void) | null) {
    this.onMotion = fn;
  }

  private setMotion(m: Motion) {
    this.motionState = m;
    this.onMotion?.(m);
  }

  /**
   * Stop motion (06, after founder review): the creature goes to the centre of its card by its
   * own locomotion while the frame eases home, then everything stops and the last frame stays.
   * Under reduced motion, or off screen where nobody sees it, it is one cut to the centre pose.
   * Before the creature has drawn it simply mounts stopped.
   */
  stopMotion() {
    if (this.destroyed || this.mode === "stage" || this.motionState !== "playing") return;
    this.engaged = false;
    this.synthetic = null;
    this.settling = false;
    this.asleep = false;
    this.text?.reset();
    this.stopT = 0;
    this.setMotion("stopping");
    if (!this.creature || !this.shown) return this.setMotion("stopped");
    if (this.reduced || !this.runnable()) return this.cutToCentre();
    this.kick();
  }

  /** Play motion: roaming eases back in from the centre pose. */
  playMotion() {
    if (this.destroyed || this.mode === "stage" || this.motionState === "playing") return;
    this.setMotion("playing");
    this.ease = 0;
    this.lastActivity = performance.now();
    if (!this.creature || !this.shown) return;
    if (this.reduced) this.drawOnce();
    else this.kick();
  }

  private cutToCentre() {
    const creature = this.creature;
    if (!creature) return this.setMotion("stopped");
    cancelAnimationFrame(this.frameId);
    this.stop("stopped");
    this.pan = { x: 0, y: 0 };
    this.panV = { x: 0, y: 0 };
    this.setMotion("stopped");
    creature.centre(this.input(0));
    this.redraw();
  }

  /** Draws the current state once without advancing it (resize while stopped, the stopped mount). */
  private redraw() {
    const creature = this.creature;
    if (!creature || this.destroyed || this.failed) return;
    if (this.reduced && this.motionState === "playing") return this.drawOnce();
    if (this.reduced && this.motionState === "stopping") return this.cutToCentre();
    creature.draw(this.input(0));
    this.show();
    this.stats.frames += 1;
    if (this.motionState !== "playing") this.stats.state = "stopped";
  }

  /**
   * The frame follow (06, after founder review). The creature's bounds (its footprint, drawn with
   * the current pan) stay inside the card: nothing moves while they are inside an inner safe area;
   * near the edges the frame eases along on a critically damped spring, never faster than the
   * creature; a hard guard keeps every part at or inside the card's edge. Stopping: home to 0.
   */
  private follow(dt: number, bounds: Bounds | null) {
    this.lastBounds = bounds;
    // A frame that does not advance (the swap from the still, a redraw) never moves the frame.
    if (dt <= 0 && !this.reduced) return;
    const w = this.w;
    const h = this.h;
    const before = { x: this.pan.x, y: this.pan.y };
    let tx = 0;
    let ty = 0;
    if (bounds && this.motionState === "playing") {
      const sx = Math.max(MARGIN + 24, 0.14 * w);
      const sy = MARGIN + 24;
      const bw = bounds.r - bounds.l;
      let dx = 0;
      if (bw > w - 2 * sx) dx = w / 2 - (bounds.l + bounds.r) / 2;
      else if (bounds.l < sx) dx = sx - bounds.l;
      else if (bounds.r > w - sx) dx = w - sx - bounds.r;
      // Vertically the band is home: the frame lifts only while the creature is near the card's
      // foot, and comes back down as far as its bounds allow, so the world never creeps up under
      // the text and the creature is never carried toward it.
      let ty0 = Math.min(0, this.pan.y + (h - sy - bounds.b));
      if (bounds.t < sy) ty0 = Math.max(ty0, this.pan.y + (sy - bounds.t));
      tx = clamp(this.pan.x + dx, -MAX_PAN.x, MAX_PAN.x);
      ty = clamp(ty0, -MAX_PAN.y, MAX_PAN.y);
    }
    if (this.reduced || dt <= 0) {
      if (this.reduced) {
        this.pan = { x: tx, y: ty };
        this.panV = { x: 0, y: 0 };
      }
    } else {
      // Never faster than the creature itself (plus a little, so it can settle).
      const c = bounds ? { x: (bounds.l + bounds.r) / 2, y: (bounds.t + bounds.b) / 2 } : null;
      const cv = c && this.lastCentre ? Math.hypot(c.x - this.lastCentre.x, c.y - this.lastCentre.y) / dt : 0;
      this.lastCentre = c;
      const vmax = this.motionState === "playing" ? cv + 24 : 160;
      const n = Math.max(1, Math.ceil((dt * PAN_OMEGA) / 0.25));
      const step = dt / n;
      for (let i = 0; i < n; i++) {
        for (const k of ["x", "y"] as const) {
          const target = k === "x" ? tx : ty;
          const a = PAN_OMEGA * PAN_OMEGA * (target - this.pan[k]) - 2 * PAN_OMEGA * this.panV[k];
          this.panV[k] = clamp(this.panV[k] + a * step, -vmax, vmax);
          this.pan[k] += this.panV[k] * step;
        }
      }
    }
    // The hard guard: no part past the card's edge, ever (fast moves may touch it). It holds while
    // stopping too, so the frame comes home no faster than the creature walks to the centre.
    if (bounds) {
      const ox = this.pan.x - before.x;
      const oy = this.pan.y - before.y;
      const l = bounds.l + ox;
      const r = bounds.r + ox;
      const b = bounds.b + oy;
      if (r - l <= w) {
        if (l < 0) this.pan.x -= l;
        else if (r > w) this.pan.x -= r - w;
      }
      if (b > h) this.pan.y -= b - h;
      this.pan.x = clamp(this.pan.x, -MAX_PAN.x, MAX_PAN.x);
      this.pan.y = clamp(this.pan.y, -MAX_PAN.y, MAX_PAN.y);
    }
  }

  /** The focus point for this creature now, in canvas CSS px. */
  focusPoint() {
    return this.creature?.focusPoint(this.input(0)) ?? { x: this.w / 2, y: this.bandTop + this.bandH / 2 };
  }

  probe() {
    return this.creature?.probe(this.input(0)) ?? null;
  }

  force(f: Force) {
    this.forcedPan = f && (f.px !== undefined || f.py !== undefined) ? { x: f.px ?? 0, y: f.py ?? 0 } : null;
    if (this.forcedPan) this.pan = { ...this.forcedPan };
    this.creature?.force(f);
    if (this.reduced && this.mode === "card") this.drawOnce();
  }

  /**
   * Test and build hook (scripts/creature-stills.mjs): draws the current state and returns every
   * layer composited into one PNG data URL with its transparency, at the canvas resolution.
   */
  snapshot(): string | null {
    const creature = this.creature;
    const first = this.canvases[0];
    if (!creature || !first) return null;
    creature.draw(this.input(0));
    const out = document.createElement("canvas");
    out.width = first.width;
    out.height = first.height;
    const ctx = out.getContext("2d");
    if (!ctx) return null;
    for (const c of this.canvases) ctx.drawImage(c, 0, 0);
    return out.toDataURL("image/png");
  }

  /** Whether the loop may run now (06, section 2). */
  private runnable() {
    if (!this.creature || this.destroyed || this.failed || document.hidden) return false;
    if (this.mode === "stage") return this.ratio > 0;
    if (this.reduced) return false;
    if (this.motionState === "stopped") return false;
    if (this.asleep) return false;
    return this.ratio >= (this.fine ? VIEW_FINE : VIEW_TOUCH) || (this.engaged && this.ratio > 0);
  }

  kick() {
    if (this.running || !this.runnable()) return;
    this.running = true;
    this.stats.running = true;
    this.last = performance.now() - 16;
    this.lastDrawn = 0;
    this.rafs = 0;
    this.frameId = requestAnimationFrame((t) => this.frame(t));
  }

  private schedule() {
    this.frameId = requestAnimationFrame((t) => this.frame(t));
  }

  private stop(state: string) {
    this.running = false;
    this.stats.running = false;
    this.stats.state = state;
  }

  /** Reduced motion (card): one frame for this change, no loop (06, section 5). */
  private drawOnce() {
    const creature = this.creature;
    if (!creature || this.destroyed || this.failed) return;
    cancelAnimationFrame(this.frameId);
    this.stop("reduced");
    this.text?.reset();
    const engaged = this.engaged;
    const origin = engaged ? this.focusPoint() : null;
    const keep = this.synthetic;
    if (origin) this.synthetic = { x: origin.x, y: origin.y, t: performance.now() };
    const saved = this.realInside;
    this.realInside = false;
    const input = this.input(0);
    if (this.motionState !== "playing") creature.centre(input);
    else creature.step(input);
    creature.draw(input);
    this.realInside = saved;
    this.synthetic = keep;
    this.show();
    this.stats.frames += 1;
  }

  private show() {
    if (this.shown) return;
    this.shown = true;
    this.layer.style.visibility = "";
    this.el.setAttribute("data-live", "");
    this.opts.onReady?.();
  }

  private frame(now: number) {
    const creature = this.creature;
    this.rafs += 1;
    if (!creature || !this.runnable()) {
      // Stopping where nobody sees it: one cut to the centre, so the control never hangs on "Stopping".
      if (creature && this.motionState === "stopping") return this.cutToCentre();
      return this.stop(this.asleep ? "asleep" : "paused");
    }
    // Roaming: a frame only every 31 ms or more (30 fps). Stage, awake and stopping: every display frame.
    const roaming = this.mode === "card" && !this.engaged && this.motionState === "playing";
    if (roaming && this.lastDrawn && now - this.lastDrawn < ROAM_MS) {
      this.schedule();
      return;
    }
    const began = performance.now();
    const raw = FIXED ? this.rafs / 60 : clamp((now - this.last) / 1000, 0.001, 1 / 20) * TS;
    this.rafs = 0;
    this.last = now;
    this.lastDrawn = now;
    // Roaming eases in after the swap: the first frame is the still's state (06, section 2).
    let scale = 1;
    if (this.mode === "card") {
      scale = this.shown && !HOLD ? smooth(clamp(this.ease / EASE_IN, 0, 1)) : 0;
      if (this.shown) this.ease += raw;
    }
    // Touch: settle and sleep after 20 s without a scroll or touch.
    if (this.mode === "card" && !this.fine && !this.settling && performance.now() - this.lastActivity > TOUCH_IDLE_MS) {
      this.settling = true;
      this.settleT = 0;
    }
    const stopping = this.motionState === "stopping";
    const input = this.input(stopping ? raw : raw * scale);
    // The first live frame is the primed state itself (the still): drawn, not stepped. A step
    // with dt = 0 means "pose only" to a creature, which is reduced motion's, not this.
    if (input.dt > 0) creature.step(input);
    this.speed *= Math.exp(-raw * 6);
    const print = creature.footprint(input);
    this.text?.frame(input.dt, print);
    // The frame follows the creature; the draw uses the new pan, so the bounds move with it.
    const bounds = this.mode === "card" ? boundsOf(print) : null;
    const was = { x: this.pan.x, y: this.pan.y };
    if (this.mode === "card" && !this.forcedPan) this.follow(input.dt, bounds);
    const drawn = { ...input, pan: { x: this.pan.x + this.centreFix(), y: this.pan.y } };
    creature.draw(drawn);
    this.show();
    if (bounds && input.dt > 0) {
      const ox = this.pan.x - was.x;
      const oy = this.pan.y - was.y;
      const over = Math.max(0, -(bounds.l + ox), bounds.r + ox - this.w, -(bounds.t + oy), bounds.b + oy - this.h);
      const near = Math.min(bounds.l + ox, this.w - bounds.r - ox, this.h - bounds.b - oy) < MARGIN;
      this.frameLog.frames += 1;
      this.frameLog.maxOver = Math.max(this.frameLog.maxOver, over);
      if (near) this.frameLog.nearFrames += 1;
    }
    if (stopping) {
      this.stopT += raw;
      const home = Math.abs(this.pan.x) < 0.5 && Math.abs(this.pan.y) < 0.5;
      if (this.stopT > STOP_CAP) return this.cutToCentre();
      if (creature.atCentre(drawn) && home) {
        this.pan = { x: 0, y: 0 };
        this.panV = { x: 0, y: 0 };
        this.stop("stopped");
        this.setMotion("stopped");
        return;
      }
    }
    const cost = performance.now() - began;
    this.stats.frames += 1;
    this.stats.ms.push(cost);
    if (this.stats.ms.length > 600) this.stats.ms.shift();
    this.stats.state = this.engaged ? "awake" : this.settling ? "settling" : roaming ? "roaming" : "stage";

    if (this.settling) {
      this.settleT += raw;
      if (creature.settled(input) || this.settleT > SETTLE_CAP) {
        this.settling = false;
        this.asleep = true;
        this.text?.reset();
        return this.stop("asleep");
      }
    }
    if (this.mode === "stage" && this.reduced) {
      // The prototypes' reduced path: a still frame every half second.
      this.timer = window.setTimeout(() => (this.frameId = requestAnimationFrame((t) => this.frame(t))), 500);
      return;
    }
    this.schedule();
  }

  private fail() {
    if (this.failed) return;
    this.failed = true;
    this.stop("failed");
    this.el.removeAttribute("data-live");
    this.layer.remove();
    this.text?.reset();
    this.opts.onFail?.();
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.timer);
    for (const cleanup of this.cleanups) cleanup();
    this.cleanups = [];
    this.creature?.destroy();
    this.creature = null;
    this.text?.reset();
    this.el.removeAttribute("data-live");
    this.layer.remove();
    this.stop("destroyed");
  }
}
