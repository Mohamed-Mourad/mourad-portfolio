/*
  Surface: the host a scene runs in. It owns what every live canvas on the site needs and no
  scene should rewrite:
  - the canvases, their device-pixel ratio (capped) and resizing;
  - visibility: a scene runs only while enough of its element is in view, never in a hidden tab;
  - reduced motion: no loop at all, one frame per change;
  - the run and sleep loop: frames only while the scene says it still moves (or was kicked),
    optionally throttled while not engaged, and on touch asleep after a while without a gesture;
  - the page's motion state (./motion), behind the Stop motion control.
  The scene owns only its state and its drawing. Framework-free.
*/
import { programsReady } from "./gl";
import { clamp } from "./math";
import { joinMotion, motionChanged, type MotionWish } from "./motion";
import type { Size } from "./types";

/** What a scene is given each frame. */
export type FrameInput = {
  /** Seconds to advance. 0: draw the current state without advancing it. */
  dt: number;
  /** performance.now() of this frame, in ms. */
  now: number;
  size: Size;
  /** prefers-reduced-motion: reduce. The surface never loops then; dt is always 0. */
  reduced: boolean;
  /** Hovered or focused (the surface's owner says so through engage()). */
  engaged: boolean;
  /** The page's motion is stopped, or the surface is going to sleep: finish and come to rest. */
  stop: boolean;
};

export interface Scene {
  /** False when WebGL2 or a program is unavailable: the surface gives up and the still stays. */
  readonly ok: boolean;
  /** The WebGL canvas, so the surface can watch for a lost context and wait for its programs. */
  readonly glCanvas: HTMLCanvasElement | null;
  /** The canvases have been resized (already done by the surface); update projections. */
  resize(size: Size): void;
  /** Advances by input.dt and draws. Returns true while it still has motion of its own to show. */
  frame(input: FrameInput): boolean;
  /** Jumps to the state it would come to rest in and draws it: reduced motion, a stop off screen. */
  finish(input: FrameInput): void;
  /** Frees GL resources. */
  destroy(): void;
}

export type SceneHost = {
  el: HTMLElement;
  size: Size;
  /** Adds a canvas layer above the ones added before it, sized by the surface. */
  canvas(): HTMLCanvasElement;
};

export type SceneFactory = (host: SceneHost) => Scene;

export type SurfaceOptions = {
  /** Share of the element that must be in view to run: with a fine pointer, and on touch. */
  view?: { fine: number; touch: number };
  /** While not engaged, a frame only when this many ms have passed (31 = 30 fps). 0: every frame. */
  idleMs?: number;
  /** Touch: with no scroll, touch or key for this long (ms), the scene finishes and sleeps. 0: never. */
  sleepAfterMs?: number;
  /** Device-pixel ratio cap. */
  maxDpr?: number;
  /** A stop or a sleep that has not come to rest after this long (s) is finished at once. */
  restCap?: number;
  /** Whether the page's Stop motion control applies to this surface. */
  obeyMotion?: boolean;
  /** Called once, on the frame the canvases are first shown. */
  onReady?: () => void;
  /** Called if the scene cannot run or its context is lost. The canvases are removed. */
  onFail?: () => void;
};

export type SurfaceState = "idle" | "running" | "paused" | "asleep" | "reduced" | "stopped" | "failed" | "destroyed";

export type SurfaceStats = { frames: number; ms: number[]; state: SurfaceState };

const DEFAULTS = { view: { fine: 0.2, touch: 0.6 }, idleMs: 0, sleepAfterMs: 20000, maxDpr: 2, restCap: 8, obeyMotion: true };

export class Surface {
  readonly el: HTMLElement;
  /** The layer that holds the canvases: hidden from assistive tech and from the pointer. */
  readonly layer: HTMLDivElement;
  readonly stats: SurfaceStats = { frames: 0, ms: [], state: "idle" };
  private scene: Scene | null = null;
  private canvases: HTMLCanvasElement[] = [];
  private opts: Required<Omit<SurfaceOptions, "onReady" | "onFail">> & Pick<SurfaceOptions, "onReady" | "onFail">;
  private reduceQ = matchMedia("(prefers-reduced-motion: reduce)");
  private fineQ = matchMedia("(hover: hover) and (pointer: fine)");
  private reduced = this.reduceQ.matches;
  private size: Size = { w: 1, h: 1, dpr: 1 };
  private ratio = 0;
  private engaged = false;
  private wantsMore = true;
  private running = false;
  private frameId = 0;
  private last = 0;
  private lastDrawn = 0;
  private shown = false;
  private failed = false;
  private destroyed = false;
  private wish: MotionWish = "playing";
  private resting = false;
  private restT = 0;
  private asleep = false;
  private lastActivity = 0;
  private cleanups: Array<() => void> = [];

  constructor(el: HTMLElement, options: SurfaceOptions = {}) {
    this.el = el;
    this.opts = { ...DEFAULTS, ...options, view: options.view ?? DEFAULTS.view };
    this.layer = document.createElement("div");
    this.layer.setAttribute("aria-hidden", "true");
    // Hidden until the first frame is drawn: until then whatever is under it (a still) shows.
    this.layer.style.cssText = "position:absolute;inset:0;pointer-events:none;visibility:hidden";
    el.append(this.layer);
  }

  /** Builds the scene, waits for its programs and fonts, and draws its first frame. False if it cannot run. */
  async start(factory: SceneFactory, fonts: readonly string[] = []): Promise<boolean> {
    this.measure();
    try {
      this.scene = factory({ el: this.el, size: { ...this.size }, canvas: () => this.addCanvas() });
    } catch (error) {
      console.error(error);
      this.scene = null;
    }
    const scene = this.scene;
    if (!scene || !scene.ok) {
      this.fail();
      return false;
    }
    this.resize();
    const gl = scene.glCanvas;
    if (gl) {
      const lost = (event: Event) => {
        event.preventDefault();
        this.fail();
      };
      gl.addEventListener("webglcontextlost", lost);
      this.cleanups.push(() => gl.removeEventListener("webglcontextlost", lost));
      const ctx = gl.getContext("webgl2");
      if (ctx) {
        try {
          // Programs link in parallel while the page goes on; nothing waits on the driver.
          await programsReady(ctx);
        } catch (error) {
          console.error(error);
          this.fail();
          return false;
        }
      }
    }
    try {
      await Promise.all(fonts.map((f) => document.fonts.load(f)));
    } catch {
      /* a missing face falls back; drawing goes ahead */
    }
    if (this.destroyed || this.failed) return false;
    this.listen();
    this.lastActivity = performance.now();
    if (this.opts.obeyMotion) {
      this.cleanups.push(
        joinMotion({
          apply: (wish) => this.applyMotion(wish),
          stopping: () => this.wish === "stopped" && this.resting && this.running,
        }),
      );
    }
    if (this.reduced || this.wish === "stopped") this.finishNow();
    else this.kick();
    return true;
  }

  /** Hovered or focused: runs at the display's full rate, and runs at any share in view. */
  engage(on: boolean) {
    if (this.engaged === on) return;
    this.engaged = on;
    this.touch();
  }

  /** Something changed (a pointer move, a hover state): draw again, looping while the scene moves. */
  touch() {
    if (this.destroyed || this.failed || !this.scene) return;
    this.lastActivity = performance.now();
    if (this.asleep) this.asleep = false;
    this.wantsMore = true;
    if (this.reduced || (this.wish === "stopped" && !this.resting)) return this.drawStill();
    this.kick();
  }

  get state(): SurfaceState {
    return this.stats.state;
  }

  private input(dt: number, now: number): FrameInput {
    return {
      dt,
      now,
      size: { ...this.size },
      reduced: this.reduced,
      engaged: this.engaged,
      stop: this.wish === "stopped" || this.asleep,
    };
  }

  private addCanvas() {
    const c = document.createElement("canvas");
    c.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    this.layer.append(c);
    this.canvases.push(c);
    return c;
  }

  private measure() {
    this.size = {
      w: Math.max(1, this.el.clientWidth),
      h: Math.max(1, this.el.clientHeight),
      dpr: Math.min(this.opts.maxDpr, window.devicePixelRatio || 1),
    };
  }

  private resize() {
    this.measure();
    for (const c of this.canvases) {
      c.width = Math.max(1, Math.round(this.size.w * this.size.dpr));
      c.height = Math.max(1, Math.round(this.size.h * this.size.dpr));
    }
    this.scene?.resize({ ...this.size });
  }

  private listen() {
    const on = (target: EventTarget, type: string, fn: () => void, opts?: AddEventListenerOptions) => {
      target.addEventListener(type, fn, opts);
      this.cleanups.push(() => target.removeEventListener(type, fn, opts));
    };
    const resize = new ResizeObserver(() => {
      this.resize();
      // A resize changes the picture: one frame of the current state, then on as before.
      this.drawStill();
      this.kick();
    });
    resize.observe(this.el);
    this.cleanups.push(() => resize.disconnect());
    const seen = new IntersectionObserver(
      ([entry]) => {
        this.ratio = entry?.isIntersecting ? entry.intersectionRatio : 0;
        this.kick();
      },
      { threshold: [0, 0.05, 0.2, 0.4, 0.6, 0.8, 1] },
    );
    seen.observe(this.el);
    this.cleanups.push(() => seen.disconnect());
    on(document, "visibilitychange", () => this.kick());
    on(this.reduceQ, "change", () => {
      this.reduced = this.reduceQ.matches;
      if (this.reduced) this.finishNow();
      else this.touch();
    });
    // Touch: a scroll, touch or key anywhere on the page is someone looking.
    const activity = () => {
      this.lastActivity = performance.now();
      if (this.asleep) {
        this.asleep = false;
        this.wantsMore = true;
        this.kick();
      }
    };
    for (const type of ["scroll", "touchstart", "pointerdown", "wheel", "keydown"]) on(window, type, activity, { passive: true });
  }

  private applyMotion(wish: MotionWish) {
    if (this.wish === wish) return;
    this.wish = wish;
    if (!this.scene || this.destroyed || this.failed) return;
    if (wish === "stopped") {
      // On screen the scene finishes on its own; where nobody sees it, or reduced, at once.
      this.resting = true;
      this.restT = 0;
      this.wantsMore = true;
      if (this.reduced || !this.shown || !this.visible()) return this.finishNow();
      this.kick();
    } else {
      this.resting = false;
      this.wantsMore = true;
      if (this.reduced) this.drawStill();
      else this.kick();
    }
  }

  private visible() {
    if (document.hidden) return false;
    const share = this.fineQ.matches ? this.opts.view.fine : this.opts.view.touch;
    return this.ratio >= share || (this.engaged && this.ratio > 0);
  }

  /** Whether the loop may run now. */
  private runnable() {
    if (!this.scene || this.destroyed || this.failed || this.reduced) return false;
    if (this.wish === "stopped" && !this.resting) return false;
    if (this.asleep && !this.resting) return false;
    return this.wantsMore && this.visible();
  }

  private kick() {
    if (this.running || !this.runnable()) return;
    this.running = true;
    this.stats.state = "running";
    this.last = performance.now() - 16;
    this.lastDrawn = 0;
    this.frameId = requestAnimationFrame((t) => this.frame(t));
  }

  private halt(state: SurfaceState) {
    cancelAnimationFrame(this.frameId);
    this.running = false;
    this.stats.state = state;
    if (this.wish === "stopped") motionChanged();
  }

  /** Draws the current state once without advancing it. */
  private drawStill() {
    const scene = this.scene;
    if (!scene || this.destroyed || this.failed) return;
    if (this.reduced) return this.finishNow();
    scene.frame(this.input(0, performance.now()));
    this.show();
    this.stats.frames += 1;
  }

  /** Reduced motion, or a stop nobody sees: the rest state in one frame, no loop. */
  private finishNow() {
    const scene = this.scene;
    if (!scene || this.destroyed || this.failed) return;
    this.resting = false;
    this.wantsMore = false;
    scene.finish(this.input(0, performance.now()));
    this.show();
    this.stats.frames += 1;
    this.halt(this.reduced ? "reduced" : this.wish === "stopped" ? "stopped" : "idle");
  }

  private show() {
    if (this.shown) return;
    this.shown = true;
    this.layer.style.visibility = "";
    this.el.setAttribute("data-live", "");
    this.opts.onReady?.();
  }

  private frame(now: number) {
    const scene = this.scene;
    if (!scene || !this.runnable()) {
      // Coming to rest where nobody sees it: at once, so the control never hangs on "Stopping".
      if (scene && this.resting && !this.failed && !this.destroyed) return this.finishNow();
      return this.halt(this.asleep ? "asleep" : "paused");
    }
    const throttled = this.opts.idleMs > 0 && !this.engaged && !this.resting;
    if (throttled && this.lastDrawn && now - this.lastDrawn < this.opts.idleMs) {
      this.frameId = requestAnimationFrame((t) => this.frame(t));
      return;
    }
    const began = performance.now();
    const dt = clamp((now - this.last) / 1000, 0.001, 1 / 20);
    this.last = now;
    this.lastDrawn = now;
    // Touch: finish and sleep after a while without a gesture.
    if (this.opts.sleepAfterMs > 0 && !this.fineQ.matches && !this.asleep && now - this.lastActivity > this.opts.sleepAfterMs) {
      this.asleep = true;
      this.resting = true;
      this.restT = 0;
    }
    this.wantsMore = scene.frame(this.input(dt, now));
    this.show();
    this.stats.frames += 1;
    this.stats.ms.push(performance.now() - began);
    if (this.stats.ms.length > 600) this.stats.ms.shift();
    if (this.resting) {
      this.restT += dt;
      if (this.restT > this.opts.restCap) return this.finishNow();
      if (!this.wantsMore) {
        this.resting = false;
        return this.halt(this.wish === "stopped" ? "stopped" : "asleep");
      }
    }
    if (!this.wantsMore) return this.halt("idle");
    this.frameId = requestAnimationFrame((t) => this.frame(t));
  }

  private fail() {
    if (this.failed) return;
    this.failed = true;
    this.halt("failed");
    this.el.removeAttribute("data-live");
    this.layer.remove();
    this.opts.onFail?.();
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.frameId);
    for (const cleanup of this.cleanups) cleanup();
    this.cleanups = [];
    this.scene?.destroy();
    this.scene = null;
    this.el.removeAttribute("data-live");
    this.layer.remove();
    this.running = false;
    this.stats.state = "destroyed";
  }
}
