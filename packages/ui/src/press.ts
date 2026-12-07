/*
  Touch and pen presses on buttons (docs/design/mourad-com/21-touch-press.md, section 2). The mouse
  is never handled here: it keeps its hover.

  - Hold: a finger held still for HOLD_MS lights the button. Moving past SLOP, or the browser taking
    the touch for a scroll (pointercancel), drops it: a swipe never lights a button.
  - Press: the click is held back until the button has been lit for `showFor()` ms, then sent again,
    so the effect is seen before the page changes or the form opens.
*/

/** How long a finger rests on something before it counts as a hold. */
export const HOLD_MS = 160;
/** How far a finger may drift and still be holding, in CSS px. */
const SLOP = 10;
/** After the finger lifts, how long to wait for the click before giving up (a long-press menu sends none). */
const CLICK_WINDOW = 700;

export type PressHandlers = {
  /** The button a target belongs to, or null. */
  find: (target: EventTarget | null) => HTMLElement | null;
  /** Light the button, with the finger at (x, y) in client px. */
  light: (el: HTMLElement, x: number, y: number) => void;
  /** The finger moved while the button is lit. */
  move?: (el: HTMLElement, x: number, y: number) => void;
  unlight: (el: HTMLElement) => void;
  /** How long the button must have been lit before a press goes through, in ms. */
  showFor: () => number;
};

type Press = {
  el: HTMLElement;
  id: number;
  x: number;
  y: number;
  /** When it lit, or 0. */
  litAt: number;
  up: boolean;
  timer: number;
  fallback: number;
};

/** Watches touch and pen presses under `root`. Returns the cleanup. */
export function watchPress(root: Document | HTMLElement, h: PressHandlers): () => void {
  let press: Press | null = null;
  // A click held back, and the click being sent again (which must pass).
  let pending: HTMLElement | null = null;
  let passing: HTMLElement | null = null;
  let sendTimer = 0;

  const isTouch = (e: PointerEvent) => e.pointerType === "touch" || e.pointerType === "pen";

  const lightNow = (p: Press) => {
    if (p.litAt) return;
    p.litAt = performance.now();
    h.light(p.el, p.x, p.y);
  };
  const end = () => {
    if (!press) return;
    window.clearTimeout(press.timer);
    window.clearTimeout(press.fallback);
    if (press.litAt) h.unlight(press.el);
    press = null;
  };

  const onDown = (e: PointerEvent) => {
    if (!isTouch(e) || !e.isPrimary || pending) return;
    const el = h.find(e.target);
    if (!el) return;
    end();
    const p: Press = { el, id: e.pointerId, x: e.clientX, y: e.clientY, litAt: 0, up: false, timer: 0, fallback: 0 };
    p.timer = window.setTimeout(() => {
      if (press === p && !p.up) lightNow(p);
    }, HOLD_MS);
    press = p;
  };
  const onMove = (e: PointerEvent) => {
    if (!press || e.pointerId !== press.id || press.up) return;
    if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > SLOP) end();
    else if (press.litAt) h.move?.(press.el, e.clientX, e.clientY);
  };
  const onUp = (e: PointerEvent) => {
    if (!press || e.pointerId !== press.id) return;
    window.clearTimeout(press.timer);
    press.up = true;
    press.fallback = window.setTimeout(() => {
      if (!pending) end();
    }, CLICK_WINDOW);
  };
  const onCancel = (e: PointerEvent) => {
    if (press && e.pointerId === press.id && !pending) end();
  };

  const onClick = (e: MouseEvent) => {
    const el = h.find(e.target);
    if (!el || el === passing) return;
    // A second tap while the first is still waiting does nothing.
    if (el === pending) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    const p = press;
    if (!p || !p.up || p.el !== el) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    window.clearTimeout(p.fallback);
    lightNow(p);
    pending = el;
    const wait = Math.max(0, h.showFor() - (performance.now() - p.litAt));
    sendTimer = window.setTimeout(() => {
      pending = null;
      passing = el;
      try {
        el.click();
      } finally {
        passing = null;
      }
      if (press === p) end();
    }, wait);
  };

  // Back from the back-forward cache: nothing is being pressed.
  const onPageShow = (e: PageTransitionEvent) => {
    if (!e.persisted) return;
    window.clearTimeout(sendTimer);
    pending = null;
    end();
  };

  const opts = { passive: true } as const;
  root.addEventListener("pointerdown", onDown as EventListener, opts);
  root.addEventListener("pointermove", onMove as EventListener, opts);
  root.addEventListener("pointerup", onUp as EventListener, opts);
  root.addEventListener("pointercancel", onCancel as EventListener, opts);
  root.addEventListener("click", onClick as EventListener, true);
  window.addEventListener("pageshow", onPageShow);
  return () => {
    window.clearTimeout(sendTimer);
    if (press) {
      window.clearTimeout(press.timer);
      window.clearTimeout(press.fallback);
    }
    root.removeEventListener("pointerdown", onDown as EventListener);
    root.removeEventListener("pointermove", onMove as EventListener);
    root.removeEventListener("pointerup", onUp as EventListener);
    root.removeEventListener("pointercancel", onCancel as EventListener);
    root.removeEventListener("click", onClick as EventListener, true);
    window.removeEventListener("pageshow", onPageShow);
  };
}
