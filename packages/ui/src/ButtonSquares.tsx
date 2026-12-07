"use client";

import { useEffect } from "react";
import styles from "./Button.module.css";
import { watchPress } from "./press";
import { ALPHA, CELL, PITCH, blockBox, brightBlock, centered, glow, glowAt, hash2, levelOf, noise, swell } from "./grid-cells";

/*
  The squares on every button (Button.tsx). Mounted once per app: it listens on the document, so
  buttons rendered later (another page, a form's state) need nothing of their own.

  On hover with a mouse, or keyboard focus, the hero grid's squares dissolve in over the button and
  in a ring two cells deep round it, each cell appearing whole at its own moment; they dissolve out
  on leaving. The ring's cells go up to level 3, those under the label up to level 2. The color is
  the button's --squares (ink, or an arm). Under a mouse, the cells near the cursor glow; the 2 × 2
  block nearest it is the brightest, swollen until its cells touch, and on ink buttons the lens
  (Button.tsx) turns the letters over that block black. One rAF loop
  runs only while some button is changing.
  Reduced motion, or the page's Stop motion: the squares show and hide at once.
  Touch (21-touch-press.md, section 2): a still hold lights them, and a press lights them before it
  goes through (press.ts). The mouse paths below never see touch, so desktop is unchanged.
*/

const IN_MS = 240;
const OUT_MS = 200;
const RING_CAP = 3;
const FILL_CAP = 2;
/** Room round the button for the centered ring: its inset, two rows, and up to one step of slack. */
const MARGIN = 3 * PITCH;
const SCALE = 0.045 * PITCH;

type Squares = {
  el: HTMLElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  dpr: number;
  color: string;
  alphas: readonly number[];
  lit: number;
  from: number;
  to: number;
  start: number;
  pointer: boolean;
  keyed: boolean;
  /** The cursor on the canvas, while it is over the button. */
  gx: number;
  gy: number;
};

export function ButtonSquares() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const root = document.documentElement;
    const still = () => reduce.matches || root.getAttribute("data-page-motion") !== "playing";
    const all = new WeakMap<HTMLElement, Squares>();
    const moving = new Set<Squares>();
    // Lit buttons whose cursor moved: drawn once on the next frame.
    const dirty = new Set<Squares>();
    let frame = 0;

    const find = (target: EventTarget | null) => {
      const el = target instanceof Element ? target.closest<HTMLElement>(`.${styles.button}`) : null;
      // A button without the slot draws its own squares (Start a project).
      return el?.querySelector<HTMLElement>(`:scope > .${styles.squares}`) ? el : null;
    };

    const setUp = (el: HTMLElement): Squares | null => {
      let sq = all.get(el);
      if (!sq) {
        const slot = el.querySelector<HTMLElement>(`:scope > .${styles.squares}`);
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        if (!slot || !ctx) return null;
        slot.append(canvas);
        sq = { el, canvas, ctx, w: 0, h: 0, dpr: 1, color: "", alphas: [], lit: 0, from: 0, to: 0, start: -1, pointer: false, keyed: false, gx: 0, gy: 0 };
        all.set(el, sq);
      }
      // Sized, and its color read, each time it lights: the button may have changed since.
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      if (w !== sq.w || h !== sq.h || dpr !== sq.dpr) {
        sq.w = w;
        sq.h = h;
        sq.dpr = dpr;
        const cw = w + 2 * MARGIN;
        const ch = h + 2 * MARGIN;
        sq.canvas.width = Math.round(cw * dpr);
        sq.canvas.height = Math.round(ch * dpr);
        sq.canvas.style.width = `${cw}px`;
        sq.canvas.style.height = `${ch}px`;
        // The slot is the padding box: the border box starts one border width further out.
        const border = parseFloat(getComputedStyle(el).borderLeftWidth) || 0;
        sq.canvas.style.left = `${-MARGIN - border}px`;
        sq.canvas.style.top = `${-MARGIN - border}px`;
      }
      const name = getComputedStyle(el).getPropertyValue("--squares").trim() || "ink";
      sq.color = getComputedStyle(root).getPropertyValue(`--${name}`).trim() || "#ecebe6";
      sq.alphas = ALPHA[name] ?? ALPHA.ink ?? [0, 0, 0, 0, 0];
      return sq;
    };

    const draw = (sq: Squares, dissolve: boolean) => {
      const { ctx, dpr } = sq;
      ctx.clearRect(0, 0, sq.canvas.width, sq.canvas.height);
      if (sq.lit <= 0) return;
      ctx.fillStyle = sq.color;
      // The lattice centered on the button, as on a hero card: two cells outside every side, and
      // inside it only the cells wholly within the button (none straddling its border).
      const box = { x: MARGIN, y: MARGIN, w: sq.w, h: sq.h };
      const c = centered(box);
      const ox = Math.round(c.ox * dpr) / dpr;
      const oy = Math.round(c.oy * dpr) / dpr;
      const size = Math.round(CELL * dpr);
      // The 2 × 2 block nearest the cursor: at full glow, and the lens (black letters, ink buttons) exactly over it.
      const blk = sq.pointer ? brightBlock(sq.gx, sq.gy, ox, oy) : null;
      if (blk) {
        const bb = blockBox(blk.i, blk.j, ox, oy);
        const border = (sq.el.offsetWidth - sq.el.clientWidth) / 2;
        sq.el.style.setProperty("--lx", `${bb.x - MARGIN - border}px`);
        sq.el.style.setProperty("--ly", `${bb.y - MARGIN - border}px`);
        sq.el.style.setProperty("--ls", `${bb.size}px`);
      }
      for (let j = 0; j < c.ny; j++) {
        for (let i = 0; i < c.nx; i++) {
          const x = ox + i * PITCH;
          const y = oy + j * PITCH;
          const inside = Math.min(i, j, c.nx - 1 - i, c.ny - 1 - j) >= 2;
          if (inside && (x < box.x || y < box.y || x + CELL > box.x + box.w || y + CELL > box.y + box.h)) continue;
          const level = Math.min(levelOf(noise(i * SCALE + 0.5, j * SCALE + 0.5)), inside ? FILL_CAP : RING_CAP);
          let a = sq.alphas[level] ?? 0;
          if (dissolve) {
            if (hash2(i + 0.37, j + 0.61) >= sq.lit) continue;
          } else a *= sq.lit;
          const inBlock = !!blk && (i === blk.i || i === blk.i + 1) && (j === blk.j || j === blk.j + 1);
          const g = inBlock ? 1 : sq.pointer ? glowAt(x + CELL / 2 - sq.gx, y + CELL / 2 - sq.gy) : 0;
          if (g > 0) a = glow(a, g);
          if (a < 0.004) continue;
          ctx.globalAlpha = a;
          if (g > 0) {
            const e = swell(g);
            const x0 = Math.round((x - e) * dpr);
            const y0 = Math.round((y - e) * dpr);
            ctx.fillRect(x0, y0, Math.round((x + CELL + e) * dpr) - x0, Math.round((y + CELL + e) * dpr) - y0);
          } else ctx.fillRect(Math.round(x * dpr), Math.round(y * dpr), size, size);
        }
      }
      ctx.globalAlpha = 1;
    };

    const tick = () => {
      frame = 0;
      const now = performance.now();
      for (const sq of moving) {
        if (sq.start < 0) sq.start = now;
        const dur = (sq.to ? IN_MS : OUT_MS) * Math.abs(sq.to - sq.from);
        const t = dur > 0 ? Math.min(1, (now - sq.start) / dur) : 1;
        sq.lit = sq.from + (sq.to - sq.from) * t;
        draw(sq, true);
        if (t >= 1) moving.delete(sq);
      }
      for (const sq of dirty) if (!moving.has(sq)) draw(sq, !still());
      dirty.clear();
      if (moving.size) frame = requestAnimationFrame(tick);
    };

    const update = (el: HTMLElement) => {
      const sq = all.get(el) ?? setUp(el);
      if (!sq) return;
      const to = sq.pointer || sq.keyed ? 1 : 0;
      if (to === 1 && sq.to !== 1) setUp(el);
      if (still()) {
        moving.delete(sq);
        sq.lit = to;
        sq.to = to;
        draw(sq, false);
        return;
      }
      if (sq.to === to && (moving.has(sq) || sq.lit === to)) return;
      sq.from = sq.lit;
      sq.to = to;
      sq.start = -1;
      moving.add(sq);
      if (!frame) frame = requestAnimationFrame(tick);
    };

    /** Follows the cursor (the glow and its brightest block are placed as the canvas is drawn). */
    const aim = (sq: Squares, e: { clientX: number; clientY: number }) => {
      const r = sq.el.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      sq.gx = x + MARGIN;
      sq.gy = y + MARGIN;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const el = find(e.target);
      const sq = el ? all.get(el) : undefined;
      if (!sq || !sq.pointer) return;
      aim(sq, e);
      dirty.add(sq);
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const el = find(e.target);
      if (!el) return;
      const sq = all.get(el) ?? setUp(el);
      if (!sq || sq.pointer) return;
      sq.pointer = true;
      aim(sq, e);
      el.style.setProperty("--lens", "1");
      update(el);
    };
    const onOut = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const el = find(e.target);
      if (!el || (e.relatedTarget instanceof Node && el.contains(e.relatedTarget))) return;
      const sq = all.get(el);
      if (!sq) return;
      sq.pointer = false;
      el.style.setProperty("--lens", "0");
      dirty.add(sq);
      update(el);
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const onFocusIn = (e: FocusEvent) => {
      const el = find(e.target);
      if (!el || !el.matches(":focus-visible")) return;
      const sq = all.get(el) ?? setUp(el);
      if (!sq) return;
      sq.keyed = true;
      update(el);
    };
    const onFocusOut = (e: FocusEvent) => {
      const el = find(e.target);
      const sq = el ? all.get(el) : undefined;
      if (!el || !sq) return;
      sq.keyed = false;
      update(el);
    };

    const stopPress = watchPress(document, {
      find,
      light: (el, clientX, clientY) => {
        const sq = all.get(el) ?? setUp(el);
        if (!sq) return;
        sq.pointer = true;
        aim(sq, { clientX, clientY });
        el.style.setProperty("--lens", "1");
        update(el);
      },
      move: (el, clientX, clientY) => {
        const sq = all.get(el);
        if (!sq || !sq.pointer) return;
        aim(sq, { clientX, clientY });
        dirty.add(sq);
        if (!frame) frame = requestAnimationFrame(tick);
      },
      unlight: (el) => {
        const sq = all.get(el);
        if (!sq) return;
        sq.pointer = false;
        el.style.setProperty("--lens", "0");
        dirty.add(sq);
        update(el);
        if (!frame) frame = requestAnimationFrame(tick);
      },
      showFor: () => (still() ? 120 : IN_MS + 80),
    });

    document.addEventListener("pointerover", onOver);
    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerout", onOut);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    return () => {
      cancelAnimationFrame(frame);
      stopPress();
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerout", onOut);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
    };
  }, []);

  return null;
}
