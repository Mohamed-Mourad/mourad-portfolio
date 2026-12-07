"use client";

import { useEffect, useRef } from "react";
import type { ArtData, Box, LineArt as LineArtType } from "./engine";
import styles from "../how.module.css";

/** Where the drawings live while the line is in the air: above and below the band, so it is never cut. */
const PAD_T = 72;
const PAD_B = 24;
const DWELL = 60; // a pointer passing through draws nothing
const GRACE = 120; // a small overshoot past the steps erases nothing
const WANTS = "(min-width: 1024px) and (hover: hover) and (pointer: fine)";

/**
 * The commission drawings (spec 18): one line, drawn as the step being pointed at, peeled off and
 * carried to the next step, erased on leaving. A pointer interaction only: it runs where the
 * steps are in one row and there is a fine pointer to hover with; elsewhere it renders nothing
 * and the band is not reserved (how.module.css). Decorative: the canvas is aria-hidden and
 * nothing is focusable. The engine and the drawings load on the first approach.
 */
export function CommissionArt({ list }: { list: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ol = document.getElementById(list);
    const canvas = canvasRef.current;
    if (!ol || !canvas) return;
    const wants = window.matchMedia(WANTS);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const root = document.documentElement;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let art: LineArtType | null = null;
    let loading: Promise<void> | null = null;
    let frame = 0;
    let timer = 0;
    let onScreen = false;
    let pointed: number | null = null; // the step under the pointer, after dwell
    let pending: number | null = null;
    let ink = "#b9b8b2";
    let size = { w: 0, h: 0, dpr: 1 };

    const items = () => Array.from(ol.querySelectorAll<HTMLElement>(":scope > li"));
    const still = () => reduce.matches || root.getAttribute("data-page-motion") !== "playing";

    const measure = () => {
      if (!art) return;
      const r = ol.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const boxes: Box[] = items().map((li) => {
        const b = li.querySelector<HTMLElement>(`.${styles.art}`)!.getBoundingClientRect();
        return { x: b.left - r.left, y: b.top - r.top + PAD_T, w: b.width, h: b.height };
      });
      const band = boxes[0]?.h ?? 0;
      const w = r.width, h = band + PAD_T + PAD_B;
      if (w !== size.w || h !== size.h || dpr !== size.dpr) {
        size = { w, h, dpr };
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
      }
      ink = getComputedStyle(ol).getPropertyValue("--ink-soft").trim() || ink;
      art.setBoxes(boxes);
      paint();
    };

    const paint = () => {
      if (!art) return;
      ctx.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
      ctx.clearRect(0, 0, size.w, size.h);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.25;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      art.draw(ctx);
    };

    const loop = (t: number) => {
      frame = 0;
      if (!art) return;
      const moving = art.frame(t);
      paint();
      if (moving && onScreen) frame = requestAnimationFrame(loop);
    };
    const kick = () => {
      if (!frame && art && onScreen) frame = requestAnimationFrame(loop);
    };

    const load = () => {
      if (!loading)
        loading = Promise.all([import("./engine"), fetch("/how/commission-art.json").then((r) => r.json() as Promise<ArtData>)]).then(([m, data]) => {
          art = new m.LineArt(data);
          art.setReduced(still());
          measure();
        });
      return loading;
    };

    /** Light step k (or none) on the rail. */
    const mark = (k: number | null) => {
      ol.toggleAttribute("data-pointing", k !== null);
      items().forEach((li, i) => li.toggleAttribute("data-on", i === k));
    };

    /** Show step k (or nothing), on the line and on the rail. */
    const go = (k: number | null) => {
      pointed = k;
      mark(k);
      void load().then(() => {
        if (!art || pointed !== k) return;
        art.target(k, performance.now());
        kick();
      });
    };

    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !wants.matches) return;
      const li = (e.target as HTMLElement).closest<HTMLElement>(`#${list} > li`);
      if (!li) return;
      const k = items().indexOf(li);
      if (k === pending || (k === pointed && !timer)) return;
      window.clearTimeout(timer);
      pending = k;
      // from outside, wait a moment; along the row, follow at once
      timer = window.setTimeout(
        () => {
          timer = 0;
          go(pending);
        },
        pointed === null ? DWELL : 0,
      );
    };
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      window.clearTimeout(timer);
      pending = null;
      timer = window.setTimeout(() => {
        timer = 0;
        if (pointed !== null) go(null);
      }, pointed === null ? 0 : GRACE);
    };

    /*
      Touch, and wherever the drawings are off (21-touch-press.md, section 3): a press lights its
      step on the rail and keeps it lit until another is pressed. No drawing: the band is desktop's.
    */
    let pressType = "";
    let picked: number | null = null;
    const onDown = (e: PointerEvent) => {
      pressType = e.pointerType;
    };
    const onTap = (e: MouseEvent) => {
      if (wants.matches || pressType === "mouse") return;
      const li = (e.target as HTMLElement).closest<HTMLElement>(`#${list} > li`);
      if (!li) return;
      picked = items().indexOf(li);
      mark(picked);
    };

    // Load on approach: within a screen of the steps.
    const near = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting && wants.matches) {
          void load();
          near.disconnect();
        }
      },
      { rootMargin: "100% 0px" },
    );
    near.observe(ol);
    // Nothing runs off-screen; leaving the screen clears the line.
    const seen = new IntersectionObserver(([e]) => {
      onScreen = !!e?.isIntersecting;
      if (!onScreen) {
        cancelAnimationFrame(frame);
        frame = 0;
        art?.clear();
        paint();
        if (pointed !== null) go(null);
      }
    });
    seen.observe(ol);
    const resize = new ResizeObserver(() => measure());
    resize.observe(ol);
    void document.fonts?.ready.then(measure);

    const onMode = () => {
      art?.setReduced(still());
      paint();
    };
    const onWants = () => {
      if (!wants.matches) {
        art?.clear();
        paint();
        if (pointed !== null) go(null);
      } else if (picked !== null) {
        // Now a desktop layout: a pressed step gives way to hover.
        picked = null;
        mark(null);
      }
    };
    const motion = new MutationObserver(onMode);
    motion.observe(root, { attributes: true, attributeFilter: ["data-page-motion"] });
    reduce.addEventListener("change", onMode);
    wants.addEventListener("change", onWants);
    ol.addEventListener("pointerover", onOver);
    ol.addEventListener("pointerleave", onLeave);
    ol.addEventListener("pointerdown", onDown, { passive: true });
    ol.addEventListener("click", onTap);

    return () => {
      ol.removeEventListener("pointerdown", onDown);
      ol.removeEventListener("click", onTap);
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      near.disconnect();
      seen.disconnect();
      resize.disconnect();
      motion.disconnect();
      reduce.removeEventListener("change", onMode);
      wants.removeEventListener("change", onWants);
      ol.removeEventListener("pointerover", onOver);
      ol.removeEventListener("pointerleave", onLeave);
      ol.removeAttribute("data-pointing");
      items().forEach((li) => li.removeAttribute("data-on"));
    };
  }, [list]);

  return <canvas ref={canvasRef} className={styles.artCanvas} aria-hidden="true" style={{ top: -PAD_T }} />;
}
