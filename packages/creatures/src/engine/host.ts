/*
  Specimen: the host every creature runs in. It owns the canvases and their device-pixel ratio
  (capped at 2), resizing, the pause when off screen or in a background tab, the run/sleep loop,
  pointer input and reduced motion. The creature owns only its simulation and its drawing.
  Spec: docs/design/morad-com/05-creatures-in-cards.md, sections 2–4.
*/
import { clamp, lerp } from "./math";
import type { Creature, CreatureFactory, Fonts, Input, Mode, Palette, Sample } from "./types";

const params = typeof location === "undefined" ? new URLSearchParams() : new URLSearchParams(location.search);
/** Test hook: one 1/60 s step per drawn frame, so captures on slow renderers show true speed. */
export const FIXED = params.has("fixed");
/** Test hook: time scale. */
export const TS = Number(params.get("ts")) || 1;

/** Settling stops after this long however it is going (05, section 2). */
const SETTLE_CAP = 12;
/** While another creature is awake, a settling one draws at about this interval (30 fps). */
const THROTTLE_MS = 33;
const PRIME_SLICE_MS = 6;

export type SpecimenOptions = {
  mode: Mode;
  /** The element whose pointer drives the creature: the card in card mode. Defaults to the slot. */
  host?: HTMLElement;
  /** Called once, on the frame the canvas is first shown. */
  onReady?: () => void;
  /** Called if WebGL2 is unavailable or the context is lost. The canvases are removed. */
  onFail?: () => void;
};

export type Stats = { frames: number; ms: number[]; running: boolean };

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

/** Reads the creature's colours from the tokens on (or inherited by) the slot. */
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
  return { ink, accent, ground, inkRgb: rgb(ink), accentRgb: rgb(accent) };
}

/** The app's self-hosted families, from --serif and --mono (never a font CDN). */
export function readFonts(el: HTMLElement): Fonts {
  const css = getComputedStyle(el);
  return {
    serif: css.getPropertyValue("--serif").trim() || "Georgia, serif",
    mono: css.getPropertyValue("--mono").trim() || "ui-monospace, monospace",
  };
}

export class Specimen {
  readonly el: HTMLElement;
  readonly mode: Mode;
  readonly layer: HTMLDivElement;
  creature: Creature | null = null;
  private canvases: HTMLCanvasElement[] = [];
  private hostEl: HTMLElement;
  private opts: SpecimenOptions;
  private reduceQ = matchMedia("(prefers-reduced-motion: reduce)");
  private reduced = this.reduceQ.matches;
  private visible = true;
  private running = false;
  private frameId = 0;
  private timer = 0;
  private idleTimer = 0;
  private last = 0;
  private extraFrame = false;
  private shown = false;
  private failed = false;
  private destroyed = false;
  private dpr = 1;
  private w = 1;
  private h = 1;
  // pointer
  private real: Sample | null = null;
  private realInside = false;
  private synthetic: Sample | null = null;
  private speed = 0;
  // engagement
  private engaged: boolean;
  private restAt = 0;
  private throttled = false;
  private cleanups: Array<() => void> = [];
  readonly stats: Stats = { frames: 0, ms: [], running: false };

  constructor(el: HTMLElement, opts: SpecimenOptions) {
    this.el = el;
    this.mode = opts.mode;
    this.opts = opts;
    this.hostEl = opts.host ?? el;
    this.engaged = opts.mode === "stage";
    this.layer = document.createElement("div");
    this.layer.setAttribute("aria-hidden", "true");
    // Hidden until the first frame is drawn: until then the still is what shows.
    this.layer.style.cssText = "position:absolute;inset:0;pointer-events:none;visibility:hidden";
    el.append(this.layer);
  }

  /** Builds the creature and draws its first frame. Resolves false if it cannot run. */
  async start(factory: CreatureFactory, palette: Palette, fonts: Fonts): Promise<boolean> {
    const host = { el: this.el, mode: this.mode, palette, fonts, canvas: () => this.addCanvas() };
    this.measure();
    try {
      this.creature = factory(host);
    } catch {
      this.creature = null;
    }
    const creature = this.creature;
    if (!creature || !creature.ok) {
      this.fail();
      return false;
    }
    this.resize();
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
    // Labels and readouts are drawn in the app's fonts: wait for them before the first frame.
    try {
      await Promise.all([document.fonts.load(`10px ${fonts.mono}`), document.fonts.load(`italic 17px ${fonts.serif}`)]);
    } catch {
      /* a missing face falls back; drawing goes ahead */
    }
    if (this.mode === "card") await this.prime(creature);
    if (this.destroyed || this.failed) return false;
    this.kick();
    return true;
  }

  /** Card mode: the simulation runs forward to its rest state without drawing, in small slices. */
  private async prime(creature: Creature) {
    let left = creature.primeSteps;
    while (left > 0 && !this.destroyed) {
      const began = performance.now();
      while (left > 0 && performance.now() - began < PRIME_SLICE_MS) {
        creature.step(this.input(1 / 60));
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
  }

  private resize() {
    this.measure();
    for (const c of this.canvases) {
      c.width = Math.max(1, Math.round(this.w * this.dpr));
      c.height = Math.max(1, Math.round(this.h * this.dpr));
    }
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
    // Card mode follows a fine pointer only: touch is the one showing (05, section 3).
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
    // Presses exist only on the stage. In a card every click is the link's (05, section 3).
    if (this.mode === "stage")
      on(this.el, "pointerdown", (e) => {
        const p = this.pos(e);
        this.real = p;
        this.realInside = true;
        this.creature?.press?.(p, this.input(0), e.pointerType);
        this.kick();
      });
    const resize = new ResizeObserver(() => {
      this.resize();
      this.kick();
    });
    resize.observe(this.el);
    this.cleanups.push(() => resize.disconnect());
    const seen = new IntersectionObserver(([entry]) => {
      this.visible = entry?.isIntersecting ?? true;
      this.kick();
    });
    seen.observe(this.el);
    this.cleanups.push(() => seen.disconnect());
    const onVisible = () => this.kick();
    document.addEventListener("visibilitychange", onVisible);
    this.cleanups.push(() => document.removeEventListener("visibilitychange", onVisible));
    const onReduce = () => {
      this.reduced = this.reduceQ.matches;
      this.kick();
    };
    this.reduceQ.addEventListener("change", onReduce);
    this.cleanups.push(() => this.reduceQ.removeEventListener("change", onReduce));
  }

  private pointer(): { pointer: Sample | null; inside: boolean } {
    if (!this.engaged) return { pointer: null, inside: false };
    if (this.realInside && this.real) return { pointer: this.real, inside: true };
    if (this.synthetic) return { pointer: this.synthetic, inside: true };
    return { pointer: this.real, inside: false };
  }

  private input(dt: number): Input {
    const { pointer, inside } = this.pointer();
    return { dt, w: this.w, h: this.h, dpr: this.dpr, pointer, inside, speed: this.speed, reduced: this.reduced, engaged: this.engaged, mode: this.mode };
  }

  /** Card mode: the creature receives its input. `origin` is the focus/touch point (slot CSS px); omit for the real pointer. */
  wake(origin?: { x: number; y: number }) {
    if (this.destroyed) return;
    this.engaged = true;
    this.synthetic = origin ? { x: origin.x, y: origin.y, t: performance.now() } : null;
    this.kick();
  }

  /** Card mode: the input has gone. The creature settles to rest, then the loop stops. */
  rest() {
    if (this.destroyed || this.mode === "stage") return;
    if (this.engaged) this.restAt = performance.now();
    this.engaged = false;
    this.synthetic = null;
    this.creature?.rest();
    this.kick();
  }

  get awake() {
    return this.engaged;
  }

  /** The focus point for this creature at the slot's current size. */
  focusPoint() {
    return this.creature?.focusPoint(this.w, this.h) ?? { x: this.w / 2, y: this.h / 2 };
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

  /** While another creature is awake, this one (settling) draws at 30 fps. */
  setThrottle(on: boolean) {
    this.throttled = on;
  }

  kick() {
    window.clearTimeout(this.idleTimer);
    if (this.running || this.destroyed || this.failed || !this.creature || !this.visible || document.hidden) return;
    this.running = true;
    this.stats.running = true;
    this.last = performance.now() - 16;
    this.frameId = requestAnimationFrame((t) => this.frame(t));
  }

  private schedule() {
    this.frameId = requestAnimationFrame((t) => this.frame(t));
  }

  private stop() {
    this.running = false;
    this.stats.running = false;
  }

  private frame(now: number) {
    const creature = this.creature;
    if (!creature || this.destroyed || this.failed) return this.stop();
    if (!this.visible || document.hidden) return this.stop();
    // Settling while another creature is awake: skip display frames until ~33 ms have passed (30 fps).
    if (this.throttled && !this.engaged && this.mode === "card" && now - this.last < THROTTLE_MS - 2) {
      this.schedule();
      return;
    }
    const began = performance.now();
    const dt = FIXED ? 1 / 60 : clamp((now - this.last) / 1000, 0.001, 1 / 20) * TS;
    this.last = now;
    const input = this.input(dt);
    creature.step(input);
    this.speed *= Math.exp(-dt * 6);
    creature.draw(input);
    if (!this.shown) {
      this.shown = true;
      this.layer.style.visibility = "";
      this.el.setAttribute("data-live", "");
      this.opts.onReady?.();
    }
    const cost = performance.now() - began;
    this.stats.frames += 1;
    this.stats.ms.push(cost);
    if (this.stats.ms.length > 600) this.stats.ms.shift();

    const settled = creature.settled(input);
    const capped = this.mode === "card" && !this.engaged && this.restAt > 0 && (performance.now() - this.restAt) / 1000 > SETTLE_CAP;
    if (!settled && !capped) {
      this.extraFrame = false;
      const quiet = this.mode === "stage" ? (creature.quiet?.(input) ?? 0) : 0;
      if (quiet > 0) this.timer = window.setTimeout(() => (this.frameId = requestAnimationFrame((t) => this.frame(t))), quiet);
      else this.schedule();
      return;
    }
    // One more frame after the pose settles, so the last frame drawn shows it (the prototypes'
    // reduced paths stopped one frame early).
    if (!this.extraFrame && !capped) {
      this.extraFrame = true;
      this.schedule();
      return;
    }
    this.extraFrame = false;
    this.restAt = 0;
    this.stop();
    if (this.mode === "stage" && !this.reduced) {
      const next = creature.idle?.();
      if (next)
        this.idleTimer = window.setTimeout(() => {
          next.run();
          this.kick();
        }, next.after);
    }
  }

  private fail() {
    if (this.failed) return;
    this.failed = true;
    this.stop();
    this.el.removeAttribute("data-live");
    this.layer.remove();
    this.opts.onFail?.();
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.timer);
    window.clearTimeout(this.idleTimer);
    for (const cleanup of this.cleanups) cleanup();
    this.cleanups = [];
    this.creature?.destroy();
    this.creature = null;
    this.el.removeAttribute("data-live");
    this.layer.remove();
    this.stop();
  }
}
