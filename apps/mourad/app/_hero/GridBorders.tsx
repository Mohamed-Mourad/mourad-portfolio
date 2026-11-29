"use client";

import { useEffect } from "react";
import styles from "./Hero.module.css";

/*
  The contribution-grid border: two rows of small square cells around each arm card, in the
  arm's color, that wake when the card is approached.
  Spec: docs/design/mourad-com/04-hero-revision.md, section B.

  One canvas per card and one shared animation loop. The loop runs only while a grid is
  changing: with nothing hovered it does not run at all, and a grid whose pointer has been
  still for a few seconds comes to rest too.
*/

const CELL = 5;
const GAP = 2;
const PITCH = CELL + GAP;
const ROWS = 2;
/** Least distance between the card's edge and the first row of cells. */
const INSET = 2;
/** The band of cells is ROWS cells and the gaps between them. */
const BAND = ROWS * PITCH - GAP;

/** Share of cells at each level, 0 to 4. Level 4 is rare. */
const SHARE = [0.34, 0.3, 0.22, 0.1, 0.04];
/**
 * Opacity per level, tuned per arm for equal brightness, not equal opacity. Level 0 is not
 * empty: like an empty day on a contributions grid it is a faint cell, so the border reads
 * as one continuous frame with brighter patches moving through it, not as a broken line.
 */
const ALPHA: Record<string, readonly number[]> = {
  labs: [0.07, 0.16, 0.3, 0.48, 0.72],
  studio: [0.05, 0.11, 0.2, 0.33, 0.52],
  robotics: [0.06, 0.11, 0.17, 0.25, 0.36],
};
/** Levels drawn in the arm's dim color (when it has one) rather than its accent. */
const DIM_BELOW = 3;
const NO_ALPHA: readonly number[] = [0, 0, 0, 0, 0];

const CHANGE_MIN = 600;
const CHANGE_SPAN = 800;
/** A cell reaches about 95% of a new level in 250 ms. */
const CROSSFADE_TAU = 85;
const RIPPLE_TRAVEL = 300;
const RIPPLE_RISE = 140;
const LEAVE = 200;
const PULSE_HOLD = 120;
const PULSE_RELEASE = 160;
/** How fast the noise field drifts along the perimeter, in CSS px per ms. */
const DRIFT = 0.04;
/** With the pointer still (or focus held) this long, the shimmer comes to rest (WCAG 2.2.2). */
const REST_AFTER = 5000;
/** The highest level a resting touch grid shows. */
const HELD_CAP = 1;

type Cell = { x: number; y: number; s: number; row: number; alpha: number; level: number; next: number; every: number };

type Grid = {
  item: HTMLElement;
  link: HTMLAnchorElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  color: string;
  /** A warmer color for the low levels, for an accent that loses its hue at low opacity. */
  dimColor: string;
  alphas: readonly number[];
  cells: Cell[];
  width: number;
  height: number;
  perimeter: number;
  dpr: number;
  /** Whether the grid should be showing. */
  on: boolean;
  /** Leave progress, 1 to 0. It is 1 whenever the grid is on. */
  vis: number;
  /** When the current ripple began, or 0 for none. */
  rippleAt: number;
  /** Where on the perimeter the ripple began. */
  rippleFrom: number;
  /** When the last press began, or 0. */
  pulseAt: number;
  /** Touch: the grid's resting state is a faint grid that holds still. */
  restsLit: boolean;
  /** True while the grid is in that resting state. */
  held: boolean;
  /** Highest level this grid may show right now. */
  cap: number;
  hovered: boolean;
  focused: boolean;
  /** When the pointer last moved over the card, or focus arrived. */
  activeAt: number;
  inView: boolean;
  /** True while any cell is still easing toward its level. */
  unsettled: boolean;
};

const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const hash2 = (x: number, y: number) => hash(x * 157.3 + y * 71.9);
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Smooth value noise, 0 to 1. Neighbors agree, so patterns hold together and travel. */
function noise(x: number, y: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = smooth(x - xi);
  const yf = smooth(y - yi);
  const top = hash2(xi, yi) + (hash2(xi + 1, yi) - hash2(xi, yi)) * xf;
  const bottom = hash2(xi, yi + 1) + (hash2(xi + 1, yi + 1) - hash2(xi, yi + 1)) * xf;
  return top + (bottom - top) * yf;
}

/** Noise values that separate the five levels, found by ranking a sample of the field. */
const THRESHOLDS = (() => {
  const sample: number[] = [];
  for (let i = 0; i < 4096; i++) sample.push(noise(hash(i) * 400, hash(i + 0.5) * 400));
  sample.sort((a, b) => a - b);
  const cuts: number[] = [];
  let total = 0;
  for (let level = 0; level < SHARE.length - 1; level++) {
    total += SHARE[level] ?? 0;
    cuts.push(sample[Math.floor(total * (sample.length - 1))] ?? 1);
  }
  return cuts;
})();

function levelAt(cell: Cell, now: number) {
  const value = noise((cell.s + now * DRIFT) * 0.045, cell.row * 0.8 + now * 0.00012);
  let level = 0;
  while (level < THRESHOLDS.length && value > (THRESHOLDS[level] ?? 1)) level++;
  return level;
}

const restAlpha = (grid: Grid, cell: Cell) => grid.alphas[Math.min(cell.level, grid.cap)] ?? 0;

/** Gives every cell a fresh level for this moment, with its change times spread out. */
function relevel(grid: Grid, now: number) {
  for (const cell of grid.cells) {
    cell.level = levelAt(cell, now);
    cell.next = now + hash2(cell.x + 0.5, cell.y + 0.5) * cell.every;
  }
}

type Box = { left: number; top: number; width: number; height: number };

/** The card's box in page coordinates. Fractional: three columns rarely divide evenly. */
function boxOf(item: HTMLElement): Box {
  const rect = item.getBoundingClientRect();
  return { left: rect.left + window.scrollX, top: rect.top + window.scrollY, width: rect.width, height: rect.height };
}

/** Spreads the cells' next change times out again, keeping their levels. Used after a rest. */
function rephase(grid: Grid, now: number) {
  for (const cell of grid.cells) cell.next = now + hash2(cell.x + 0.5, cell.y + 0.5) * cell.every;
}

/** Lays the ring out on a whole-cell lattice centered on the card: no half cells, clean corners. */
function layout(grid: Grid, box: Box) {
  const { width, height } = box;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const nx = Math.ceil((width + 2 * (INSET + BAND) + GAP) / PITCH);
  const ny = Math.ceil((height + 2 * (INSET + BAND) + GAP) / PITCH);
  const totalW = nx * PITCH - GAP;
  const totalH = ny * PITCH - GAP;

  grid.width = width;
  grid.height = height;
  grid.dpr = dpr;
  grid.canvas.width = Math.round(totalW * dpr);
  grid.canvas.height = Math.round(totalH * dpr);
  // The canvas is exactly its backing store, and starts on a whole device pixel of the page,
  // even when the card itself sits at a fraction. Otherwise the cells are resampled and soft.
  const snap = (value: number) => Math.round(value * dpr) / dpr;
  grid.canvas.style.width = `${grid.canvas.width / dpr}px`;
  grid.canvas.style.height = `${grid.canvas.height / dpr}px`;
  grid.canvas.style.left = `${snap(box.left - (totalW - width) / 2) - box.left}px`;
  grid.canvas.style.top = `${snap(box.top - (totalH - height) / 2) - box.top}px`;
  grid.perimeter = 2 * (totalW + totalH);

  const cells: Cell[] = [];
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const depth = Math.min(i, j, nx - 1 - i, ny - 1 - j);
      if (depth >= ROWS) continue;
      const x = i * PITCH;
      const y = j * PITCH;
      const cx = x + CELL / 2;
      const cy = y + CELL / 2;
      // Distance along the perimeter, clockwise from the top-left corner.
      let s: number;
      if (j < ROWS) s = cx;
      else if (j >= ny - ROWS) s = totalW + totalH + (totalW - cx);
      else if (i >= nx - ROWS) s = totalW + cy;
      else s = 2 * totalW + totalH + (totalH - cy);
      cells.push({ x, y, s, row: depth, alpha: 0, level: 0, next: 0, every: CHANGE_MIN + hash2(i + 0.37, j + 0.61) * CHANGE_SPAN });
    }
  }
  grid.cells = cells;
  relevel(grid, performance.now());
}

/** The point on the perimeter nearest to a pointer position, as a distance along it. */
function perimeterAt(grid: Grid, clientX: number, clientY: number) {
  const box = grid.canvas.getBoundingClientRect();
  const x = Math.min(Math.max(clientX - box.left, 0), box.width);
  const y = Math.min(Math.max(clientY - box.top, 0), box.height);
  const toTop = y;
  const toBottom = box.height - y;
  const toLeft = x;
  const toRight = box.width - x;
  const nearest = Math.min(toTop, toBottom, toLeft, toRight);
  if (nearest === toTop) return x;
  if (nearest === toRight) return box.width + y;
  if (nearest === toBottom) return box.width + box.height + (box.width - x);
  return 2 * box.width + box.height + (box.height - y);
}

function clear(grid: Grid) {
  grid.ctx.clearRect(0, 0, grid.canvas.width, grid.canvas.height);
}

/** Draws one frame. With `animate` false it paints the resting state and changes nothing. */
function draw(grid: Grid, now: number, dt: number, animate: boolean) {
  const { ctx, dpr, alphas } = grid;
  clear(grid);
  if (grid.vis <= 0.002) return;
  let fill = grid.color;
  ctx.fillStyle = fill;
  const size = Math.round(CELL * dpr);
  const blend = animate ? 1 - Math.exp(-dt / CROSSFADE_TAU) : 1;
  // The shimmer rests when the grid is held, or when nothing has moved for a while.
  const resting = grid.held || now - grid.activeAt > REST_AFTER;

  // Press: one level up across the grid, held briefly, then released.
  let pulse = 0;
  if (grid.pulseAt) {
    const since = now - grid.pulseAt;
    if (since < PULSE_HOLD) pulse = 1;
    else if (since < PULSE_HOLD + PULSE_RELEASE) pulse = 1 - (since - PULSE_HOLD) / PULSE_RELEASE;
    else grid.pulseAt = 0;
  }
  const rippling = grid.rippleAt > 0;
  const half = grid.perimeter / 2;
  // Leaving eases out: quick at first, slow at the end.
  const vis = grid.vis * grid.vis;
  let unsettled = false;

  for (const cell of grid.cells) {
    if (animate && !resting && now >= cell.next) {
      cell.level = levelAt(cell, now);
      // Keep the cell's own rhythm even after a long gap, so cells never all change together.
      cell.next += cell.every * Math.ceil((now - cell.next + 1) / cell.every);
    }
    const level = Math.min(cell.level, grid.cap);
    let target = alphas[level] ?? 0;
    const up = alphas[Math.min(level + 1, 4)] ?? target;

    if (rippling) {
      // Each cell wakes when the ripple reaches it, with the wavefront one level brighter.
      const away = Math.abs(cell.s - grid.rippleFrom);
      const distance = Math.min(away, grid.perimeter - away);
      const local = (now - grid.rippleAt - (distance / half) * RIPPLE_TRAVEL) / RIPPLE_RISE;
      if (local <= 0) target = 0;
      else if (local < 1) target = up * local;
      else if (local < 2) target = target + (up - target) * (2 - local);
    }
    if (pulse > 0) target = Math.min(1, target + (Math.max(up, target * 1.5) - target) * pulse);

    cell.alpha += (target - cell.alpha) * (rippling ? Math.min(1, blend * 3) : blend);
    if (Math.abs(target - cell.alpha) > 0.004) unsettled = true;
    const alpha = Math.min(1, cell.alpha * vis);
    if (alpha < 0.004) continue;
    const wanted = grid.dimColor && level < DIM_BELOW ? grid.dimColor : grid.color;
    if (wanted !== fill) {
      fill = wanted;
      ctx.fillStyle = fill;
    }
    ctx.globalAlpha = alpha;
    ctx.fillRect(Math.round(cell.x * dpr), Math.round(cell.y * dpr), size, size);
  }
  ctx.globalAlpha = 1;
  grid.unsettled = unsettled;
  // The ripple is over once the last cell has risen and its wavefront has settled.
  if (rippling && now - grid.rippleAt > RIPPLE_TRAVEL + 2 * RIPPLE_RISE) grid.rippleAt = 0;
}

export function GridBorders() {
  useEffect(() => {
    const items = Array.from(document.querySelectorAll<HTMLElement>("#arms > li"));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const hover = window.matchMedia("(hover: hover) and (pointer: fine)");
    const root = getComputedStyle(document.documentElement);
    const grids: Grid[] = [];
    const cleanups: Array<() => void> = [];
    let frame = 0;
    let last = 0;

    const loop = (now: number) => {
      // The first frame after waking has no real interval: its timestamp can precede `last`.
      const dt = Math.min(Math.max(now - last, 0), 50);
      last = now;
      let busy = false;
      // A review script can ask for the loop's cost by creating window.__gridStats first.
      const stats = (window as { __gridStats?: { frames: number; ms: number; max: number } }).__gridStats;
      const began = stats ? performance.now() : 0;
      for (const grid of grids) {
        // Enter: the ripple does the revealing. Leave: everything fades out together.
        if (grid.on) grid.vis = 1;
        else if (grid.vis > 0) {
          grid.vis = Math.max(0, grid.vis - dt / LEAVE);
          if (grid.vis === 0) {
            clear(grid);
            continue;
          }
        } else continue;
        // Nothing is drawn for a card that is off screen. It is repainted when it returns.
        if (!grid.inView) continue;
        draw(grid, now, dt, true);
        const transient = grid.rippleAt > 0 || grid.pulseAt > 0 || grid.unsettled;
        if (!grid.on) busy = busy || grid.vis > 0;
        else if (grid.held || now - grid.activeAt > REST_AFTER) busy = busy || transient;
        else busy = true;
      }
      if (stats) {
        const cost = performance.now() - began;
        stats.frames += 1;
        stats.ms += cost;
        stats.max = Math.max(stats.max, cost);
      }
      frame = busy ? requestAnimationFrame(loop) : 0;
    };
    const wake = () => {
      // Under reduced motion the grids are painted once and never animated. Starting the loop
      // would treat a painted static grid as one that is leaving, and fade it out.
      if (frame || reduce.matches) return;
      last = performance.now();
      frame = requestAnimationFrame(loop);
    };

    /** Paints the resting grid with no animation: reduced motion, and held touch grids. */
    const paintResting = (grid: Grid) => {
      grid.vis = 1;
      for (const cell of grid.cells) cell.alpha = restAlpha(grid, cell);
      draw(grid, performance.now(), 0, false);
    };

    // Read every card's box first, then write: one layout pass, not one per card.
    const boxes = items.map(boxOf);

    items.forEach((item, index) => {
      const link = item.querySelector<HTMLAnchorElement>("a[data-arm]");
      const arm = link?.dataset.arm;
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!link || !arm || !ctx) return;
      canvas.className = styles.grid ?? "";
      canvas.setAttribute("aria-hidden", "true");
      item.append(canvas);

      const grid: Grid = {
        item,
        link,
        canvas,
        ctx,
        color: root.getPropertyValue(`--${arm}`).trim() || root.getPropertyValue("--ink").trim(),
        dimColor: root.getPropertyValue(`--${arm}-dim`).trim(),
        alphas: ALPHA[arm] ?? NO_ALPHA,
        cells: [],
        width: 0,
        height: 0,
        perimeter: 1,
        dpr: 1,
        on: false,
        vis: 0,
        rippleAt: 0,
        rippleFrom: 0,
        pulseAt: 0,
        restsLit: false,
        held: false,
        cap: 4,
        hovered: false,
        focused: false,
        activeAt: 0,
        inView: true,
        unsettled: false,
      };
      grids.push(grid);

      /** Puts a touch grid into its resting state: faint, still, levels 0 and 1 only. */
      const hold = (animate: boolean) => {
        grid.on = true;
        grid.held = true;
        grid.cap = HELD_CAP;
        if (animate) wake();
        else paintResting(grid);
      };

      // Touch: whether this card has played its first-view ripple yet.
      let rippled = false;

      /** Sets the grid up for the current motion preference. Also runs when that changes. */
      const setMode = () => {
        cancelAnimationFrame(frame);
        frame = 0;
        const still = reduce.matches;
        canvas.dataset.mode = still ? "static" : "live";
        canvas.style.opacity = "";
        grid.on = false;
        grid.vis = 0;
        grid.held = false;
        grid.cap = 4;
        grid.hovered = false;
        grid.focused = false;
        grid.rippleAt = 0;
        grid.pulseAt = 0;
        layout(grid, grid.width ? boxOf(item) : (boxes[index] ?? boxOf(item)));
        if (!still) {
          clear(grid);
          // Back from reduced motion on touch: the resting grid returns without a second ripple.
          if (grid.restsLit && rippled) hold(false);
        } else if (grid.restsLit) {
          // Reduced motion on touch: the held grid, without the ripple that leads to it.
          grid.cap = HELD_CAP;
          paintResting(grid);
          canvas.style.opacity = "1";
        } else paintResting(grid);
        if (grids.some((other) => other.on || other.vis > 0)) wake();
      };
      setMode();

      const show = (from: number, ripple: boolean) => {
        if (reduce.matches) return;
        const now = performance.now();
        const wasOff = !grid.on && grid.vis === 0;
        if (wasOff) {
          relevel(grid, now);
          for (const cell of grid.cells) cell.alpha = 0;
        } else if (grid.held) {
          // Waking from the resting touch grid: new levels now, not all at once a frame later.
          relevel(grid, now);
        } else if (!grid.on) {
          // Coming back in the middle of a leave: carry on from what is on screen now.
          const shown = grid.vis * grid.vis;
          for (const cell of grid.cells) cell.alpha *= shown;
        }
        grid.on = true;
        grid.vis = 1;
        grid.held = false;
        grid.cap = 4;
        grid.activeAt = now;
        grid.rippleAt = ripple && wasOff ? now : 0;
        grid.rippleFrom = from;
        wake();
      };
      /** Leaves the awake state. A keyboard exit is instant; a pointer exit fades. */
      const hide = (instant: boolean) => {
        if (reduce.matches || grid.hovered || grid.focused) return;
        if (grid.restsLit) {
          hold(!instant);
          return;
        }
        grid.on = false;
        if (instant) {
          grid.vis = 0;
          clear(grid);
        } else wake();
      };

      const onEnter = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        grid.hovered = true;
        show(perimeterAt(grid, event.clientX, event.clientY), true);
      };
      const onMove = (event: PointerEvent) => {
        if (event.pointerType !== "mouse" || !grid.on) return;
        const now = performance.now();
        const rested = now - grid.activeAt > REST_AFTER;
        grid.activeAt = now;
        if (!rested) return;
        // Every cell's change time passed during the rest. Spread them out again, so the
        // shimmer resumes cell by cell and not as one crossfade of the whole ring.
        rephase(grid, now);
        wake();
      };
      const onLeave = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        grid.hovered = false;
        hide(false);
      };
      // Keyboard focus shows the grid at once, already in its idle state: no ripple, no morph.
      const onFocus = () => {
        if (!link.matches(":focus-visible")) return;
        grid.focused = true;
        if (reduce.matches) return;
        const wasAwake = grid.on && !grid.held;
        show(0, false);
        if (!wasAwake) for (const cell of grid.cells) cell.alpha = restAlpha(grid, cell);
      };
      // And leaves at once: two lit grids while tabbing from card to card would be an animation.
      const onBlur = () => {
        if (!grid.focused) return;
        grid.focused = false;
        hide(true);
      };
      const onDown = () => {
        if (reduce.matches || grid.vis === 0) return;
        grid.pulseAt = performance.now();
        wake();
      };
      item.addEventListener("pointerenter", onEnter);
      item.addEventListener("pointermove", onMove, { passive: true });
      item.addEventListener("pointerleave", onLeave);
      link.addEventListener("focus", onFocus);
      link.addEventListener("blur", onBlur);
      item.addEventListener("pointerdown", onDown);

      // Off screen, a grid is neither drawn nor allowed to keep the loop alive.
      const seen = new IntersectionObserver(
        ([entry]) => {
          if (!entry) return;
          grid.inView = entry.isIntersecting;
          if (!entry.isIntersecting) return;
          // Touch: one ripple when the card first comes into view, then a faint grid that holds still.
          if (grid.restsLit && !rippled && entry.intersectionRatio >= 0.6 && !reduce.matches) {
            rippled = true;
            relevel(grid, performance.now());
            for (const cell of grid.cells) cell.alpha = 0;
            grid.vis = 1;
            grid.rippleAt = performance.now();
            grid.rippleFrom = 0;
            hold(true);
          } else if (grid.on || grid.vis > 0) {
            if (grid.held) paintResting(grid);
            else wake();
          }
        },
        { threshold: [0, 0.6] },
      );
      grid.restsLit = !hover.matches;
      if (grid.restsLit && reduce.matches) setMode();
      seen.observe(item);

      const resize = new ResizeObserver(() => {
        const box = boxOf(item);
        if (Math.abs(box.width - grid.width) < 0.01 && Math.abs(box.height - grid.height) < 0.01) return;
        const showing = grid.on;
        layout(grid, box);
        if (reduce.matches || grid.held) paintResting(grid);
        else if (showing) {
          // Keep the ring lit through the change: never blink to black and fade back.
          for (const cell of grid.cells) cell.alpha = restAlpha(grid, cell);
          wake();
        } else clear(grid);
      });
      resize.observe(item);
      reduce.addEventListener("change", setMode);

      // Restored from the back-forward cache: the pointer may no longer be where it was.
      const onPageShow = (event: PageTransitionEvent) => {
        if (!event.persisted) return;
        grid.hovered = false;
        grid.focused = link.matches(":focus-visible");
        hide(true);
      };
      window.addEventListener("pageshow", onPageShow);

      cleanups.push(() => {
        item.removeEventListener("pointerenter", onEnter);
        item.removeEventListener("pointermove", onMove);
        item.removeEventListener("pointerleave", onLeave);
        link.removeEventListener("focus", onFocus);
        link.removeEventListener("blur", onBlur);
        item.removeEventListener("pointerdown", onDown);
        window.removeEventListener("pageshow", onPageShow);
        reduce.removeEventListener("change", setMode);
        seen.disconnect();
        resize.disconnect();
        canvas.remove();
      });
    });

    return () => {
      cancelAnimationFrame(frame);
      for (const cleanup of cleanups) cleanup();
    };
  }, []);

  return null;
}
