"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import cta from "../../_site/cta.module.css";
import { BriefForm } from "./BriefForm";
import { GridRing } from "./grid-ring";
import styles from "./proposal.module.css";

/*
  "Start a project": the pill that grows into the brief form (docs/design/mourad-com/19-proposal-form.md).

  One progress value, v from 0 (the pill) to 1 (the panel), drives everything that has to stay in
  step: the shell (the panel's ground, one clipped layer over the commission block), the panel's
  own clip, the stage's height, the pill and the steps fading, and the grid border. A rAF loop
  runs only while v is changing. Either direction starts from the current v, so a click during
  the other direction never jumps or restarts.
*/

const OPEN_MS = 600;
const CLOSE_MS = 400;
/** The panel's content fades in once the shell is this far grown. */
const CONTENT_AT = 0.9;
/** The pill's label is gone by this much of the way, and the steps by this. */
const PILL_BY = 0.06;
const STEPS_BY = 0.25;
/** The shell darkens from the pill's fill to the panel's ground over this share of the open. */
const DARKEN = 0.15;

/** A CSS cubic-bezier as a function of time, 0 to 1. */
function bezier(x1: number, y1: number, x2: number, y2: number) {
  const at = (a: number, b: number, t: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0;
    let hi = 1;
    let t = x;
    for (let i = 0; i < 22; i++) {
      if (at(x1, x2, t) < x) lo = t;
      else hi = t;
      t = (lo + hi) / 2;
    }
    return at(y1, y2, t);
  };
}
/** --ease-in-out and --ease-out (tokens.css): the open is a morph on screen, the close an exit. */
const easeInOut = bezier(0.77, 0, 0.175, 1);
const easeOut = bezier(0.23, 1, 0.32, 1);

const noop = () => () => {};

type Rect = { x: number; y: number; w: number; h: number };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export function Proposal({
  className,
  headClassName,
  title,
  email,
  booking,
  children,
}: {
  className?: string;
  headClassName?: string;
  title: ReactNode;
  email: string;
  booking: string | null;
  children: ReactNode;
}) {
  // false in the server render and while hydrating, true after: the pill is a link until then.
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  const [open, setOpen] = useState(false);
  // The minimum time to submit restarts each time the form is shown.
  const [shownAt, setShownAt] = useState(0);
  const block = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLButtonElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const steps = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const shell = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ctl = useRef<{ open: () => void; close: () => void } | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    const b = block.current;
    const p = pill.current;
    const s = stage.current;
    const st = steps.current;
    const pn = panel.current;
    const sh = shell.current;
    const cv = canvas.current;
    if (!b || !p || !s || !st || !pn || !sh || !cv) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const root = document.documentElement;
    const still = () => reduce.matches || root.getAttribute("data-page-motion") !== "playing";
    const ring = new GridRing(cv, getComputedStyle(b).getPropertyValue("--studio").trim() || "#ff6a4d");

    let v = 0;
    let seg: { from: number; to: number; start: number; dur: number; ease: (t: number) => number; ripple: boolean } | null = null;
    let frame = 0;
    let closeStartedAt = 0;
    let fromPill: Rect = { x: 0, y: 0, w: 0, h: 0 };
    let toPanel: Rect = { x: 0, y: 0, w: 0, h: 0 };
    let h0 = 0; // the steps' height
    let h1 = 0; // the panel's height
    let pillFill = ""; // the pill's own fill when pressed (paper when hovered): the shell starts in it

    /** A box relative to the commission block. */
    const rel = (el: Element): Rect => {
      const o = b.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
    };

    /** Reads the pill's and the panel's boxes; the panel is laid out (data-proposal is not "closed"). */
    const measure = () => {
      fromPill = rel(p);
      const stageBox = rel(s);
      h0 = st.offsetHeight;
      h1 = pn.offsetHeight;
      toPanel = { x: stageBox.x, y: stageBox.y, w: stageBox.w, h: h1 };
    };

    /**
     * Focus on the first field. Opened low on the screen, the panel may have grown past the fold:
     * then the header comes up, so the form is in front of the visitor where their focus is.
     */
    const focusFirst = () => {
      const first = pn.querySelector<HTMLElement>("input:not([type=hidden]), textarea, select");
      first?.focus({ preventScroll: true });
      const r = first?.getBoundingClientRect();
      if (r && (r.bottom > window.innerHeight || r.top < 0)) {
        const head = p.parentElement?.getBoundingClientRect().top ?? 0;
        window.scrollBy({ top: head - 96, behavior: still() ? "auto" : "smooth" });
      }
    };

    const set = (phase: "closed" | "moving" | "open") => {
      b.dataset.proposal = phase;
      st.inert = phase !== "closed";
    };

    /** Applies v: the shell, the panel's clip, the stage, the pill, the steps, the ring. */
    const apply = (now: number) => {
      const r: Rect = {
        x: lerp(fromPill.x, toPanel.x, v),
        y: lerp(fromPill.y, toPanel.y, v),
        w: lerp(fromPill.w, toPanel.w, v),
        h: lerp(fromPill.h, toPanel.h, v),
      };
      const radius = (fromPill.h / 2) * (1 - v) ** 1.5;
      sh.style.clipPath = `xywh(${r.x}px ${r.y}px ${r.w}px ${r.h}px round ${radius}px)`;
      pn.style.clipPath = `xywh(${r.x - toPanel.x}px ${r.y - toPanel.y}px ${r.w}px ${r.h}px round ${radius}px)`;
      s.style.height = `${lerp(h0, h1, v)}px`;

      const tau = seg ? (now - seg.start) / OPEN_MS : 1;
      p.style.opacity = String(1 - clamp01(v / PILL_BY));
      // The shell starts in the pill's fill and darkens to the panel's ground over the first third.
      sh.style.backgroundColor = seg?.ripple && pillFill ? `color-mix(in srgb, ${pillFill} ${Math.round((1 - clamp01(tau / DARKEN)) * 100)}%, var(--bg-1))` : "";
      st.style.opacity = String(1 - clamp01(v / STEPS_BY));
      if (seg && seg.to === 1 && v >= CONTENT_AT) b.dataset.content = "in";
      // The ring: rippling while it grows from the pill, fading on the way back.
      const closing = !!seg && seg.to === 0;
      const vis = closing ? 1 - clamp01((now - closeStartedAt) / 200) : 1;
      ring.draw(r, fromPill, seg?.ripple ? tau : null, vis);
    };

    const finish = () => {
      seg = null;
      sh.style.clipPath = "";
      pn.style.clipPath = "";
      s.style.height = "";
      sh.style.backgroundColor = "";
      p.style.opacity = "";
      st.style.opacity = "";
      if (v === 1) {
        set("open");
        b.dataset.content = "in";
        ring.rest(rel(pn));
        focusFirst();
      } else {
        set("closed");
        delete b.dataset.content;
        ring.clear();
        p.focus({ preventScroll: true });
      }
    };

    const tick = () => {
      // The page clock, the one CSS transitions run on: the content's fade stays in step with the shell.
      const now = performance.now();
      frame = 0;
      if (!seg) return;
      // Each segment starts on its own first frame, on the frames' clock.
      if (seg.start < 0) seg.start = now;
      if (closeStartedAt < 0) closeStartedAt = now;
      const t = clamp01((now - seg.start) / seg.dur);
      v = lerp(seg.from, seg.to, seg.ease(t));
      apply(now);
      // The ripple outlasts the growth by a little: wait for it before resting.
      const rippling = seg.ripple && now - seg.start < OPEN_MS;
      if (t < 1 || rippling) frame = requestAnimationFrame(tick);
      else finish();
    };

    const run = (to: 0 | 1) => {
      cancelAnimationFrame(frame);
      if (still()) {
        // No morph: the steps and the panel cross-fade (CSS), the height changes at once.
        v = to;
        seg = null;
        if (to === 1) {
          set("open");
          b.dataset.content = "in";
          ring.rest(rel(pn));
          focusFirst();
        } else {
          set("closed");
          delete b.dataset.content;
          ring.clear();
          p.focus({ preventScroll: true });
        }
        return;
      }
      if (v === 0 && to === 1) {
        // Fresh open: hold the stage at the steps' height, lay the panel out, then measure.
        const fill = getComputedStyle(p).backgroundColor;
        pillFill = /^rgba\(.*,\s*0\)$|^transparent$/.test(fill) ? "" : fill;
        s.style.height = `${st.offsetHeight}px`;
        set("moving");
        measure();
        ring.size(fromPill, toPanel);
      } else if (to === 0 && !seg) {
        pillFill = "";
        // Closing from fully open: the panel's height may have changed (errors, the textarea).
        set("moving");
        measure();
        ring.size(fromPill, toPanel);
      }
      if (to === 0) {
        delete b.dataset.content;
        closeStartedAt = -1;
      }
      const left = Math.abs(to - v);
      seg = {
        from: v,
        to,
        start: -1,
        dur: Math.max(120, (to === 1 ? OPEN_MS : CLOSE_MS) * left),
        ease: to === 1 ? easeInOut : easeOut,
        ripple: to === 1 && v === 0,
      };
      frame = requestAnimationFrame(tick);
    };

    ctl.current = {
      open: () => {
        setOpen(true);
        setShownAt(Date.now());
        run(1);
      },
      close: () => {
        setOpen(false);
        run(0);
      },
    };

    // The panel's height changes while open (errors, success, the textarea's handle): keep the ring on it.
    const resize = new ResizeObserver(() => {
      if (b.dataset.proposal === "open") ring.rest(rel(pn));
    });
    resize.observe(pn);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && b.dataset.proposal !== "closed") {
        e.stopPropagation();
        ctl.current?.close();
      }
    };
    pn.addEventListener("keydown", onKey);

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      pn.removeEventListener("keydown", onKey);
      ctl.current = null;
    };
  }, [hydrated]);

  return (
    <div ref={block} className={`${className ?? ""} ${styles.block}`} data-proposal="closed">
      <div className={`${headClassName ?? ""} ${styles.head}`}>
        {title}
        {hydrated ? (
          <button ref={pill} type="button" className={`${cta.secondary} ${styles.pill}`} aria-expanded={open} aria-controls="brief-panel" onClick={() => ctl.current?.open()}>
            Start a project
          </button>
        ) : (
          // Before hydration, and without JavaScript: the same fields on /contact.
          <a className={`${cta.secondary} ${styles.pill}`} href="/contact">
            Start a project <span aria-hidden="true">→</span>
          </a>
        )}
      </div>
      <div ref={stage} className={styles.stage}>
        <div ref={steps} className={styles.steps}>
          {children}
        </div>
        <div ref={panel} id="brief-panel" className={styles.panel} role="region" aria-labelledby="brief-title">
          <BriefForm email={email} booking={booking} shownAt={shownAt} onClose={() => ctl.current?.close()} />
        </div>
      </div>
      <span ref={shell} className={styles.shell} aria-hidden="true" />
      <canvas ref={canvas} className={styles.ring} aria-hidden="true" />
    </div>
  );
}
