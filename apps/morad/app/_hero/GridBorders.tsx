"use client";

import { useEffect } from "react";
import styles from "./Hero.module.css";

/*
  The contribution-grid border: two rows of small square cells around each arm card, in the
  arm's color, that wake when the card is approached.
  Spec: docs/design/morad-com/04-hero-revision.md, section B.

  One canvas per card and one shared animation loop. The loop runs only while a grid is
  visible or fading; with nothing hovered it does not run at all.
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
  robotics: [0.035, 0.075, 0.14, 0.23, 0.36],
};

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

type Cell = { x: number; y: number; s: number; row: number; alpha: number; level: number; next: number; every: number };

type Grid = {
  item: HTMLElement;
  link: HTMLAnchorElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  color: string;
  alphas: readonly number[];
  cells: Cell[];
  perimeter: number;
  dpr: number;
  /** Whether the grid should be showing. */
  on: boolean;
  /** Overall visibility, 0 to 1. Eases toward `on`. */
  vis: number;
  /** When the current ripple began, or 0 for none. */
  rippleAt: number;
  /** Where on the perimeter the ripple began. */
  rippleFrom: number;
  /** When the last press began, or 0. */
  pulseAt: number;
  /** Touch: after the first ripple the grid holds still at levels 0 and 1. */
  held: boolean;
  /** Highest level this grid may show right now. */
  cap: number;
  hovered: boolean;
  focused: boolean;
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

/** Lays the ring out on a whole-cell lattice centered on the card: no half cells, clean corners. */
function layout(grid: Grid) {
  const width = grid.item.offsetWidth;
  const height = grid.item.offsetHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const nx = Math.ceil((width + 2 * (INSET + BAND) + GAP) / PITCH);
  const ny = Math.ceil((height + 2 * (INSET + BAND) + GAP) / PITCH);
  const totalW = nx * PITCH - GAP;
  const totalH = ny * PITCH - GAP;

  grid.dpr = dpr;
  grid.canvas.width = Math.round(totalW * dpr);
  grid.canvas.height = Math.round(totalH * dpr);
  grid.canvas.style.width = `${totalW}px`;
  grid.canvas.style.height = `${totalH}px`;
  grid.canvas.style.left = `${-(totalW - width) / 2}px`;
  grid.canvas.style.top = `${-(totalH - height) / 2}px`;
  grid.perimeter = 2 * (totalW + totalH);

  const cells: Cell[] = [];
  const now = performance.now();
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
      const seed = hash2(i + 0.37, j + 0.61);
      const cell: Cell = { x, y, s, row: depth, alpha: 0, level: 0, next: 0, every: CHANGE_MIN + seed * CHANGE_SPAN };
      cell.level = levelAt(cell, now);
      cell.next = now + seed * cell.every;
      cells.push(cell);
    }
  }
  grid.cells = cells;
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

function draw(grid: Grid, now: number, dt: number, animate: boolean) {
  const { ctx, dpr, alphas } = grid;
  ctx.clearRect(0, 0, grid.canvas.width, grid.canvas.height);
  if (grid.vis <= 0.002) return;
  ctx.fillStyle = grid.color;
  const size = Math.round(CELL * dpr);
  const blend = animate ? 1 - Math.exp(-dt / CROSSFADE_TAU) : 1;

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
    if (animate && !grid.held && now >= cell.next) {
      cell.level = Math.min(levelAt(cell, now), grid.cap);
      cell.next = now + cell.every;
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
    if (pulse > 0) target += (Math.max(up, target * 1.5) - target) * pulse;

    cell.alpha += (target - cell.alpha) * (rippling ? Math.min(1, blend * 3) : blend);
    if (Math.abs(target - cell.alpha) > 0.004) unsettled = true;
    const alpha = cell.alpha * vis;
    if (alpha < 0.004) continue;
    ctx.globalAlpha = alpha;
    ctx.fillRect(Math.round(cell.x * dpr), Math.round(cell.y * dpr), size, size);
  }
  ctx.globalAlpha = 1;
  grid.unsettled = unsettled;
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
      const dt = Math.min(now - last, 50);
      last = now;
      let busy = false;
      // A review script can ask for the loop's cost by creating window.__gridStats first.
      const stats = (window as { __gridStats?: { frames: number; ms: number; max: number } }).__gridStats;
      const began = stats ? performance.now() : 0;
      for (const grid of grids) {
        // Enter: the ripple does the revealing. Leave: everything fades out together.
        if (grid.on) grid.vis = 1;
        else if (grid.vis > 0) grid.vis = Math.max(0, grid.vis - dt / LEAVE);
        else continue;
        draw(grid, now, dt, true);
        if (!grid.on) busy = busy || grid.vis > 0;
        // A held (touch) grid stops once its ripple and any press have played out.
        else if (grid.held) busy = busy || grid.rippleAt > 0 || grid.pulseAt > 0 || grid.unsettled;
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
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(loop);
    };

    const paintStatic = (grid: Grid) => {
      grid.vis = 1;
      for (const cell of grid.cells) cell.alpha = grid.alphas[Math.min(cell.level, grid.cap)] ?? 0;
      draw(grid, performance.now(), 0, false);
    };

    for (const item of items) {
      const link = item.querySelector<HTMLAnchorElement>("a[data-arm]");
      const arm = link?.dataset.arm;
      if (!link || !arm) continue;
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) continue;
      canvas.className = styles.grid ?? "";
      canvas.setAttribute("aria-hidden", "true");
      item.append(canvas);

      const grid: Grid = {
        item,
        link,
        canvas,
        ctx,
        color: root.getPropertyValue(`--${arm}`).trim() || "#ecebe6",
        alphas: ALPHA[arm] ?? ALPHA.studio ?? [0, 0, 0, 0, 0],
        cells: [],
        perimeter: 1,
        dpr: 1,
        on: false,
        vis: 0,
        rippleAt: 0,
        rippleFrom: 0,
        pulseAt: 0,
        held: false,
        cap: 4,
        hovered: false,
        focused: false,
        unsettled: false,
      };
      grids.push(grid);

      const setMode = () => {
        const still = reduce.matches;
        canvas.dataset.mode = still ? "static" : "live";
        grid.on = false;
        grid.vis = 0;
        grid.held = false;
        grid.cap = 4;
        layout(grid);
        if (still) paintStatic(grid);
        else ctx.clearRect(0, 0, canvas.width, canvas.height);
      };
      setMode();

      const show = (from: number, ripple: boolean) => {
        if (reduce.matches) return;
        const wasOff = !grid.on && grid.vis === 0;
        grid.on = true;
        grid.held = false;
        grid.cap = 4;
        if (wasOff) {
          for (const cell of grid.cells) cell.alpha = 0;
          if (ripple) {
            grid.rippleAt = performance.now();
            grid.rippleFrom = from;
          }
        }
        wake();
      };
      const hide = () => {
        if (reduce.matches || grid.hovered || grid.focused) return;
        grid.on = false;
        wake();
      };

      const onEnter = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        grid.hovered = true;
        show(perimeterAt(grid, event.clientX, event.clientY), true);
      };
      const onLeave = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        grid.hovered = false;
        hide();
      };
      // Keyboard focus shows the grid at once: keyboard actions are not animated.
      const onFocus = () => {
        if (!link.matches(":focus-visible")) return;
        grid.focused = true;
        if (reduce.matches) return;
        const wasOff = !grid.on && grid.vis === 0;
        show(0, false);
        if (wasOff) for (const cell of grid.cells) cell.alpha = grid.alphas[cell.level] ?? 0;
        grid.vis = 1;
      };
      const onBlur = () => {
        grid.focused = false;
        hide();
      };
      const onDown = () => {
        if (reduce.matches || grid.vis === 0) return;
        grid.pulseAt = performance.now();
        wake();
      };
      item.addEventListener("pointerenter", onEnter);
      item.addEventListener("pointerleave", onLeave);
      link.addEventListener("focus", onFocus);
      link.addEventListener("blur", onBlur);
      item.addEventListener("pointerdown", onDown);

      // Touch: one ripple when the card first comes into view, then a faint grid that holds still.
      let seen: IntersectionObserver | null = null;
      if (!hover.matches) {
        seen = new IntersectionObserver(
          ([entry]) => {
            if (!entry?.isIntersecting || reduce.matches) return;
            seen?.disconnect();
            grid.cap = 1;
            for (const cell of grid.cells) {
              cell.level = Math.min(cell.level, 1);
              cell.alpha = 0;
            }
            grid.on = true;
            grid.vis = 1;
            grid.held = true;
            grid.rippleAt = performance.now();
            grid.rippleFrom = 0;
            wake();
          },
          { threshold: 0.6 },
        );
        seen.observe(item);
      }

      const resize = new ResizeObserver(() => {
        const showing = grid.on;
        const held = grid.held;
        layout(grid);
        if (reduce.matches) paintStatic(grid);
        else if (held) {
          for (const cell of grid.cells) {
            cell.level = Math.min(cell.level, 1);
            cell.alpha = grid.alphas[cell.level] ?? 0;
          }
          draw(grid, performance.now(), 0, false);
        } else if (showing) wake();
      });
      resize.observe(item);
      reduce.addEventListener("change", setMode);

      cleanups.push(() => {
        item.removeEventListener("pointerenter", onEnter);
        item.removeEventListener("pointerleave", onLeave);
        link.removeEventListener("focus", onFocus);
        link.removeEventListener("blur", onBlur);
        item.removeEventListener("pointerdown", onDown);
        reduce.removeEventListener("change", setMode);
        seen?.disconnect();
        resize.disconnect();
        canvas.remove();
      });
    }

    // Nothing is drawn while the tab is hidden.
    const onVisibility = () => {
      if (document.visibilityState === "visible" && grids.some((grid) => grid.on && !grid.held)) wake();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", onVisibility);
      for (const cleanup of cleanups) cleanup();
    };
  }, []);

  return null;
}
