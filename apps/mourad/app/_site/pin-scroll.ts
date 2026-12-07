import styles from "./pin.module.css";

/*
  Turns a PinTrack on and steps the page through its states (22-scroll-pins.md, section 1).

  Native sticky does the pinning. The stepping is ours, and only inside a pinned track:
  - Wheel: one state per gesture. The gesture's first event moves to the next state; the rest of it
    (a trackpad's inertia included) is held until the wheel has been quiet for a moment.
  - Touch: the finger scrolls freely; on lifting, the page settles one state on from where the touch
    began, in the direction it moved.
  - Anything else (keys, the scrollbar, find-in-page): once scrolling stops inside a track, it settles
    on the nearest state.
  Arriving from either side stops at the track's first or last state. Past the ends, scrolling is
  the page's own.
*/

export type Pin = {
  /** The owner's switch (the brief form turns How we work's pin off while it is open). */
  setEnabled(on: boolean): void;
  readonly pinned: boolean;
  destroy(): void;
};

/** How long the wheel must rest before a new gesture can step again. */
const WHEEL_QUIET = 180;
/** A delta this large (px) is a mouse notch, not inertia: once the last step has landed, it steps again. */
const NOTCH = 50;
/** No gesture is held longer than this (ms), however it keeps going. */
const HOLD_MAX = 2000;
/** The smooth scroll to a state is given this long before the next step may start. */
const STEP_LOCK = 520;
/** A touch must move this far to count as a step. */
const TOUCH_MIN = 24;

/** Calls `onIndex(k, dir)` when the scrolled state changes, while pinned. `dir` is 1 down, -1 up. */
export function watchPin(track: HTMLElement, onIndex: (k: number, dir: 1 | -1) => void, onPin?: (pinned: boolean) => void): Pin {
  const sticky = track.querySelector<HTMLElement>(`:scope > .${styles.sticky}`)!;
  const body = sticky.firstElementChild as HTMLElement;
  const markers = Array.from(track.querySelectorAll<HTMLElement>(`:scope > .${styles.marker}`));
  const n = markers.length;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const media = track.dataset.pinMedia ? window.matchMedia(track.dataset.pinMedia) : null;
  // The small viewport's height, as CSS sees 100svh.
  const probe = document.createElement("div");
  probe.style.cssText = "position:fixed;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none";
  document.body.append(probe);

  let enabled = true;
  let pinned = false;
  let current = -1;
  let frame = 0;

  const step = () => (n > 1 ? markers[1]!.offsetTop - markers[0]!.offsetTop : 0);
  /** The page scroll position of state k. */
  const yOf = (k: number) => track.getBoundingClientRect().top + window.scrollY + k * step();
  /** Where the page is, in states: 0 at the first, n − 1 at the last; outside the track, beyond. */
  const at = () => {
    const s = step();
    return s > 0 ? -track.getBoundingClientRect().top / s : 0;
  };
  const inside = (pos = at()) => pinned && pos > -0.02 && pos < n - 1 + 0.02;

  const update = () => {
    frame = 0;
    if (!pinned || n < 2) return;
    const k = Math.max(0, Math.min(n - 1, Math.round(at())));
    if (k === current) return;
    const dir = k > current ? 1 : -1;
    current = k;
    onIndex(k, dir);
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };

  // ----- Stepping ---------------------------------------------------------------------------------
  let lockUntil = 0;
  let target: number | null = null;
  const go = (k: number) => {
    target = k;
    lockUntil = performance.now() + STEP_LOCK;
    window.scrollTo({ top: yOf(k), behavior: reduce.matches ? "instant" : "smooth" });
  };

  /*
    One step per gesture, without ever trapping the page. After a step, the same gesture's events
    are held (its inertia must not carry on), but a hold ends as soon as any of these is true:
    - the wheel has rested WHEEL_QUIET ms (the gesture is over);
    - the step has finished and the event looks like a new push: a mouse notch (a large delta),
      a swipe speeding up again, or a turn the other way;
    - it has lasted HOLD_MAX ms;
    - the step has finished and this event would carry the page out past the track's end.
  */
  let wheelQuietAt = 0;
  let heldSince = 0; // 0 when nothing is held
  let heldDir = 0;
  let lastAbs = 0;
  const onWheel = (e: WheelEvent) => {
    if (!pinned || e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
    const dir = Math.sign(e.deltaY);
    if (!dir) return;
    const now = performance.now();
    const px = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1);
    const abs = Math.abs(px);
    const rested = now > wheelQuietAt;
    const stepped = now >= lockUntil;
    const push = stepped && (abs >= NOTCH || abs > lastAbs * 1.6 + 4 || dir !== heldDir);
    wheelQuietAt = now + WHEEL_QUIET;
    lastAbs = abs;
    if (heldSince && (rested || push || now - heldSince > HOLD_MAX)) heldSince = 0;

    const pos = at();
    const s = step();
    const next = pos + px / (s || 1);
    let k: number | null = null;
    if (inside(pos)) {
      const from = target !== null && !stepped ? target : Math.round(pos);
      const want = from + dir;
      if (want >= 0 && want <= n - 1) k = want;
    } else if (pos < 0 && next >= 0 && dir > 0) k = 0; // arriving from above: stop at the first state
    else if (pos > n - 1 && next <= n - 1 && dir < 0) k = n - 1; // from below: stop at the last

    if (k === null) {
      // Out past an end: the page's own scroll, unless a step is still landing.
      if (!stepped) e.preventDefault();
      else heldSince = 0;
      return;
    }
    e.preventDefault();
    if (heldSince) return; // the rest of a gesture that has already stepped
    heldSince = now;
    heldDir = dir;
    go(k);
  };

  let touch: { y: number; from: number | null } | null = null;
  const onTouchStart = (e: TouchEvent) => {
    if (!pinned || e.touches.length !== 1) return;
    const pos = at();
    touch = { y: window.scrollY, from: inside(pos) ? Math.round(pos) : null };
  };
  const onTouchEnd = () => {
    const t = touch;
    touch = null;
    if (!t || !pinned) return;
    const moved = window.scrollY - t.y;
    const pos = at();
    if (t.from !== null) {
      const want = Math.abs(moved) < TOUCH_MIN ? t.from : t.from + Math.sign(moved);
      // Out past an end: the page carries on by itself.
      if (want < 0 || want > n - 1) return;
      go(want);
    } else if (inside(pos)) go(moved > 0 ? 0 : n - 1);
  };

  // Keys, the scrollbar, anything else: once the page stops inside a track, settle on the nearest state.
  let settleTimer = 0;
  const settle = () => {
    if (!pinned || touch || performance.now() < lockUntil) return;
    const pos = at();
    if (!inside(pos)) return;
    const k = Math.round(pos);
    if (Math.abs(pos - k) * step() > 2) go(k);
  };
  const onScroll = () => {
    schedule();
    window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(settle, 140);
  };

  // ----- On or off --------------------------------------------------------------------------------
  const apply = () => {
    const allowed = enabled && n > 1 && (!media || media.matches);
    // The pinned layout (data-pin-ready: News stacks its rows on phones) is what must fit.
    if (allowed) track.setAttribute("data-pin-ready", "");
    const want = allowed && body.offsetHeight + padding() <= probe.offsetHeight;
    if (!want && !pinned) track.removeAttribute("data-pin-ready");
    if (want === pinned) return schedule();
    // Keep what is on screen still: if the track runs across the top of the screen, the content
    // is held where it is; anywhere else, nothing on screen moves.
    const box = track.getBoundingClientRect();
    const straddles = box.top < 0 && box.bottom > 0;
    const before = body.getBoundingClientRect().top;
    track.toggleAttribute("data-pin", want);
    if (!want) track.removeAttribute("data-pin-ready");
    pinned = want;
    if (straddles) {
      const after = body.getBoundingClientRect().top;
      window.scrollBy({ top: after - before, behavior: "instant" });
    }
    current = -1;
    onPin?.(want);
    schedule();
  };
  const padding = () =>
    track.dataset.align === "start" ? parseFloat(getComputedStyle(sticky).paddingTop) || 0 : 0;
  // Content that grows while pinned (a step's text wrapping anew) may no longer fit.
  const resize = new ResizeObserver(() => {
    if (pinned) apply();
  });
  resize.observe(body);

  window.addEventListener("resize", apply);
  media?.addEventListener("change", apply);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("touchstart", onTouchStart, { passive: true });
  window.addEventListener("touchend", onTouchEnd, { passive: true });
  window.addEventListener("touchcancel", onTouchEnd, { passive: true });
  apply();

  return {
    setEnabled(on: boolean) {
      enabled = on;
      apply();
    },
    get pinned() {
      return pinned;
    },
    destroy() {
      cancelAnimationFrame(frame);
      window.clearTimeout(settleTimer);
      resize.disconnect();
      window.removeEventListener("resize", apply);
      media?.removeEventListener("change", apply);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      track.removeAttribute("data-pin");
      track.removeAttribute("data-pin-ready");
      probe.remove();
    },
  };
}
