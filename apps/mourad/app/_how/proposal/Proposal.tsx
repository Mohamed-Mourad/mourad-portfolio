"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from "react";
import { buttonClass, buttonParts } from "@mourad/ui/Button";
import { watchPress } from "@mourad/ui/press";
import { BriefForm } from "./BriefForm";
import { GridRing, originBetween, originOf, type Rect } from "./grid-ring";
import styles from "./proposal.module.css";

/*
  "Start a project": the button that grows into the brief form (docs/design/mourad-com/19-proposal-form.md).

  Hover: the button's squares dissolve in (grid-ring.ts). Click: one progress value, v from 0 (the
  button) to 1 (the panel), drives everything that has to stay in step: the shell (the panel's
  ground, one clipped layer over the commission block), the panel's own clip, the stage's height,
  the button and the steps fading, and the squares (the inside dissolving away, the ring growing
  with a crest round it). A rAF loop runs only while something is changing. Either direction
  starts from the current v, so a click during the other direction never jumps or restarts.
*/

const OPEN_MS = 600;
const CLOSE_MS = 400;
/** The squares dissolve in on hover, and out on leaving. */
const HOVER_IN_MS = 240;
const HOVER_OUT_MS = 200;
/** The panel's content fades in once the shell is this far grown. */
const CONTENT_AT = 0.9;
/** The button's label is gone by this much of the way, and the steps by this. */
const BUTTON_BY = 0.06;
const STEPS_BY = 0.25;
/** The squares inside the button have dissolved away by this share of the open. */
const INSIDE_BY = 0.3;

/** A CSS cubic-bezier as a function of time, 0 to 1. */
function bezier(x1: number, y1: number, x2: number, y2: number) {
  const at = (a: number, b: number, t: number) =>
    3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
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

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

type Controls = { open: () => void; close: () => void };
type Shared = {
  buttonRef: RefObject<HTMLButtonElement | null>;
  ctlRef: RefObject<Controls | null>;
  open: boolean;
  setOpen: (open: boolean) => void;
};
const ProposalContext = createContext<Shared | null>(null);
const useShared = () => {
  const shared = useContext(ProposalContext);
  if (!shared) throw new Error("Proposal parts must be inside <ProposalRoot>");
  return shared;
};
// false in the server render and while hydrating, true after: the button is a link until then.
const useHydrated = () =>
  useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

/**
 * Links the button, which sits in the section header's right-hand slot, to the stage below it
 * (founder, 5 Dec 2026: the section title is the commission's own, with no subheading).
 */
export function ProposalRoot({ children }: { children: ReactNode }) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const ctlRef = useRef<Controls>(null);
  const [open, setOpen] = useState(false);
  return <ProposalContext value={{ buttonRef, ctlRef, open, setOpen }}>{children}</ProposalContext>;
}

/** Start a project: the site's button, drawn without its squares' slot, because this one's squares grow into the panel's border. */
export function ProposalButton() {
  const { buttonRef, ctlRef, open } = useShared();
  const hydrated = useHydrated();
  const cls = `${buttonClass()} ${styles.cta}`;
  if (!hydrated)
    return (
      // Before hydration, and without JavaScript: the same fields on /contact.
      <a className={cls} href="/contact">
        <span className={buttonParts.label}>Start a project</span>
        <span className={buttonParts.rule} aria-hidden="true" />
        <span className={buttonParts.sign} aria-hidden="true">
          →
        </span>
      </a>
    );
  return (
    <button
      ref={buttonRef}
      type="button"
      className={cls}
      aria-expanded={open}
      aria-controls="brief-panel"
      onClick={() => ctlRef.current?.open()}
    >
      <span className={buttonParts.label}>Start a project</span>
      <span className={buttonParts.rule} aria-hidden="true" />
      <span className={buttonParts.sign} aria-hidden="true">
        +
      </span>
    </button>
  );
}

/** The stage: the steps, and the panel the button grows into, with the shell and the squares' canvas. */
export function Proposal({
  className,
  email,
  booking,
  children,
}: {
  className?: string;
  email: string;
  booking: string | null;
  children: ReactNode;
}) {
  const { buttonRef, ctlRef, setOpen } = useShared();
  const hydrated = useHydrated();
  // The minimum time to submit restarts each time the form is shown.
  const [shownAt, setShownAt] = useState(0);
  const block = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const steps = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const shell = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!hydrated) return;
    const b = block.current;
    const p = buttonRef.current;
    const s = stage.current;
    const st = steps.current;
    const pn = panel.current;
    const sh = shell.current;
    const cv = canvas.current;
    if (!b || !p || !s || !st || !pn || !sh || !cv) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)");
    const root = document.documentElement;
    const still = () => reduce.matches || root.getAttribute("data-page-motion") !== "playing";
    const ring = new GridRing(
      cv,
      getComputedStyle(b).getPropertyValue("--studio").trim() || "#ff6a4d",
    );

    let v = 0;
    let seg: {
      from: number;
      to: number;
      start: number;
      dur: number;
      ease: (t: number) => number;
      ripple: boolean;
    } | null = null;
    let frame = 0;
    let closeStartedAt = 0;
    let fromButton: Rect = { x: 0, y: 0, w: 0, h: 0 };
    let toPanel: Rect = { x: 0, y: 0, w: 0, h: 0 };
    let h0 = 0; // the steps' height
    let h1 = 0; // the panel's height
    let shellTop = 0; // the shell reaches up to the button, in the header above the block
    // The squares on hover: how far in (0 to 1), and where that is going.
    let lit = 0;
    let hover: { from: number; to: number; start: number; dur: number } | null = null;
    let litAtClick = 0;
    let pointer = false;
    // The cursor, in block px, while it is over the button: its glow on the squares.
    let cursor: { x: number; y: number } | null = null;
    let aimed = false;
    let keyed = false;
    let sizedForButton = false;

    /** A box relative to the commission block. */
    const rel = (el: Element): Rect => {
      const o = b.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
    };

    /** Reads the button's and the panel's boxes; the panel is laid out (data-proposal is not "closed"). */
    const measure = () => {
      fromButton = rel(p);
      const stageBox = rel(s);
      h0 = st.offsetHeight;
      h1 = pn.offsetHeight;
      toPanel = { x: stageBox.x, y: stageBox.y, w: stageBox.w, h: h1 };
      shellTop = Math.min(0, Math.floor(fromButton.y));
      sh.style.top = `${shellTop}px`;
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
        const head = (p.closest("header") ?? p).getBoundingClientRect().top;
        window.scrollBy({ top: head - 96, behavior: still() ? "auto" : "smooth" });
      }
    };

    const set = (phase: "closed" | "moving" | "open") => {
      b.dataset.proposal = phase;
      st.inert = phase !== "closed";
      // Open, the button has become the panel: it keeps its place, and ✕ is the way back.
      p.toggleAttribute("data-gone", phase === "open");
    };

    const drawButton = () => {
      if (!sizedForButton) {
        const r = rel(p);
        ring.size(r, r);
        sizedForButton = true;
      }
      ring.drawButton(rel(p), lit, !still(), pointer ? cursor : null);
    };

    /** Applies v: the shell, the panel's clip, the stage, the button, the steps, the squares. */
    const apply = (now: number) => {
      const r: Rect = {
        x: lerp(fromButton.x, toPanel.x, v),
        y: lerp(fromButton.y, toPanel.y, v),
        w: lerp(fromButton.w, toPanel.w, v),
        h: lerp(fromButton.h, toPanel.h, v),
      };
      sh.style.clipPath = `xywh(${r.x}px ${r.y - shellTop}px ${r.w}px ${r.h}px)`;
      pn.style.clipPath = `xywh(${r.x - toPanel.x}px ${r.y - toPanel.y}px ${r.w}px ${r.h}px)`;
      s.style.height = `${lerp(h0, h1, v)}px`;
      p.style.opacity = String(1 - clamp01(v / BUTTON_BY));
      st.style.opacity = String(1 - clamp01(v / STEPS_BY));
      if (seg && seg.to === 1 && v >= CONTENT_AT) b.dataset.content = "in";
      // The squares: the inside dissolving away and a crest round the ring while it grows; fading on the way back.
      const tau = seg ? (now - seg.start) / OPEN_MS : 1;
      const closing = !!seg && seg.to === 0;
      const vis = closing ? 1 - clamp01((now - closeStartedAt) / 200) : 1;
      const growing = !!seg?.ripple;
      // The lattice's origin slides with the growth, from centering the button to centering the panel.
      const o = originBetween(originOf(fromButton), originOf(toPanel), v);
      ring.drawGrow(
        r,
        fromButton,
        o,
        fromButton,
        growing ? tau : null,
        litAtClick,
        vis,
        growing ? litAtClick * (1 - clamp01(tau / INSIDE_BY)) : 0,
      );
    };

    /** The squares on hover or keyboard focus, in or out. */
    const hoverTo = (to: 0 | 1) => {
      if (b.dataset.proposal !== "closed" || seg) return;
      if (still()) {
        lit = to;
        hover = null;
        if (to) drawButton();
        else ring.clear();
        return;
      }
      if (lit === to && !hover) return;
      hover = {
        from: lit,
        to,
        start: -1,
        dur: (to ? HOVER_IN_MS : HOVER_OUT_MS) * Math.abs(to - lit),
      };
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const wantLit = () => (pointer || keyed ? 1 : 0);

    const finish = () => {
      seg = null;
      sh.style.clipPath = "";
      sh.style.top = "";
      pn.style.clipPath = "";
      s.style.height = "";
      p.style.opacity = "";
      st.style.opacity = "";
      if (v === 1) {
        set("open");
        b.dataset.content = "in";
        ring.rest(rel(pn));
        focusFirst();
      } else {
        set("closed");
        b.dispatchEvent(new Event("proposal:closed"));
        delete b.dataset.content;
        ring.clear();
        lit = 0;
        sizedForButton = false;
        p.focus({ preventScroll: true });
        // A touch screen keeps :hover on the last thing tapped: only a real hover relights the squares.
        pointer = p.matches(":hover") && canHover.matches;
        keyed = p.matches(":focus-visible");
        hoverTo(wantLit());
      }
    };

    function tick() {
      // The page clock, the one CSS transitions run on: the content's fade stays in step with the shell.
      const now = performance.now();
      frame = 0;
      if (seg) {
        // Each segment starts on its own first frame.
        if (seg.start < 0) seg.start = now;
        if (closeStartedAt < 0) closeStartedAt = now;
        const t = clamp01((now - seg.start) / seg.dur);
        v = lerp(seg.from, seg.to, seg.ease(t));
        apply(now);
        // The crest outlasts the growth by a little: wait for it before resting.
        const rippling = seg.ripple && now - seg.start < OPEN_MS;
        if (t < 1 || rippling) frame = requestAnimationFrame(tick);
        else finish();
        return;
      }
      if (aimed && !hover) {
        aimed = false;
        drawButton();
      }
      if (hover) {
        aimed = false;
        if (hover.start < 0) hover.start = now;
        const t = hover.dur > 0 ? clamp01((now - hover.start) / hover.dur) : 1;
        lit = lerp(hover.from, hover.to, t);
        drawButton();
        if (t < 1) frame = requestAnimationFrame(tick);
        else hover = null;
      }
    }

    const run = (to: 0 | 1) => {
      cancelAnimationFrame(frame);
      frame = 0;
      if (to === 1 && v === 0) {
        litAtClick = lit;
        hover = null;
      }
      if (still()) {
        // No morph: the steps and the panel cross-fade (CSS), the height changes at once.
        v = to;
        seg = null;
        if (to === 1) {
          set("open");
          b.dataset.content = "in";
          ring.rest(rel(pn));
          focusFirst();
        } else finish();
        return;
      }
      if (v === 0 && to === 1) {
        // Fresh open: hold the stage at the steps' height, lay the panel out, then measure.
        s.style.height = `${st.offsetHeight}px`;
        set("moving");
        measure();
        ring.size(fromButton, toPanel);
        sizedForButton = false;
      } else if (to === 0 && !seg) {
        // Closing from fully open: the panel's height may have changed (errors, the textarea).
        set("moving");
        measure();
        ring.size(fromButton, toPanel);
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

    // Hover with a mouse, or keyboard focus, lights the squares; touch is handled by watchPress below.
    /** Follows the cursor: its glow on the squares (no lens: on an orange button the letters stay as they are). */
    const aim = (e: { clientX: number; clientY: number }) => {
      const o = b.getBoundingClientRect();
      cursor = { x: e.clientX - o.left, y: e.clientY - o.top };
    };
    const onEnter = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer = true;
      aim(e);
      hoverTo(1);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !pointer || b.dataset.proposal !== "closed" || seg) return;
      aim(e);
      aimed = true;
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer = false;
      aimed = true;
      hoverTo(wantLit());
      if (!frame && b.dataset.proposal === "closed" && !seg) frame = requestAnimationFrame(tick);
    };
    const onFocus = () => {
      keyed = p.matches(":focus-visible");
      hoverTo(wantLit());
    };
    const onBlur = () => {
      keyed = false;
      hoverTo(wantLit());
    };
    // Touch (21-touch-press.md, section 2): a still hold lights the squares, and a press lights them
    // before the form opens, so they carry into its growth.
    const stopPress = watchPress(p, {
      find: (t) => (t instanceof Node && p.contains(t) ? p : null),
      light: (_el, x, y) => {
        pointer = true;
        aim({ clientX: x, clientY: y });
        hoverTo(1);
      },
      move: (_el, x, y) => {
        if (!pointer || b.dataset.proposal !== "closed" || seg) return;
        aim({ clientX: x, clientY: y });
        aimed = true;
        if (!frame) frame = requestAnimationFrame(tick);
      },
      unlight: () => {
        pointer = false;
        aimed = true;
        hoverTo(wantLit());
        if (!frame && b.dataset.proposal === "closed" && !seg) frame = requestAnimationFrame(tick);
      },
      showFor: () => (still() ? 120 : HOVER_IN_MS + 80),
    });
    p.addEventListener("pointerenter", onEnter);
    p.addEventListener("pointermove", onMove, { passive: true });
    p.addEventListener("pointerleave", onLeave);
    p.addEventListener("focus", onFocus);
    p.addEventListener("blur", onBlur);

    ctlRef.current = {
      open: () => {
        // Anything pinned inside the stage lets go first (spec 22), so the stage measures the steps' own height.
        b.dispatchEvent(new Event("proposal:open"));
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
        ctlRef.current?.close();
      }
    };
    pn.addEventListener("keydown", onKey);

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      pn.removeEventListener("keydown", onKey);
      stopPress();
      p.removeEventListener("pointerenter", onEnter);
      p.removeEventListener("pointermove", onMove);
      p.removeEventListener("pointerleave", onLeave);
      p.removeEventListener("focus", onFocus);
      p.removeEventListener("blur", onBlur);
      ctlRef.current = null;
    };
  }, [hydrated, buttonRef, ctlRef, setOpen]);

  return (
    <div ref={block} className={`${className ?? ""} ${styles.block}`} data-proposal="closed">
      <div ref={stage} className={styles.stage}>
        <div ref={steps} className={styles.steps}>
          {children}
        </div>
        <div
          ref={panel}
          id="brief-panel"
          className={styles.panel}
          role="region"
          aria-labelledby="brief-title"
        >
          <BriefForm
            email={email}
            booking={booking}
            shownAt={shownAt}
            onClose={() => ctlRef.current?.close()}
          />
        </div>
      </div>
      <span ref={shell} className={styles.shell} aria-hidden="true" />
      <canvas ref={canvas} className={styles.ring} aria-hidden="true" />
    </div>
  );
}
