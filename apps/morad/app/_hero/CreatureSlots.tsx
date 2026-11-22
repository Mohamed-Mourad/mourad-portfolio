"use client";

import { useEffect } from "react";
import { canRunCreatures, mountCreature, preloadCreature, type Arm, type CreatureHandle } from "@morad/creatures";

/*
  Brings each card's creature to life. Spec: docs/design/morad-com/05-creatures-in-cards.md.

  Loaded after the hero's entrance and idle, with GridBorders. It holds no creature code itself:
  a creature's chunk is fetched when the pointer comes near its card, when the card is focused,
  or (touch) when it is first seen. Until then, and if WebGL2 is missing or fails, the slot keeps
  its still. With nothing hovered or focused, no creature runs.
*/

/** The grid ripple leads; the creature answers one ripple rise later (05, section 3). */
const HOLD_MS = 140;
/** Keyboard focus keeps a creature awake this long, like the grid's shimmer (WCAG 2.2.2). */
const FOCUS_MS = 5000;
/** On touch, each creature comes alive once, for this long, when its card is first seen. */
const SHOW_MS = 3500;
/** How near the pointer must come to a card for its creature to be fetched and mounted. */
const APPROACH_PX = 160;

type Slot = {
  arm: Arm;
  link: HTMLAnchorElement;
  slot: HTMLElement;
  handle: CreatureHandle | null;
  hovered: boolean;
  hold: number;
  timer: number;
};

export function CreatureSlots() {
  useEffect(() => {
    if (!canRunCreatures()) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const cleanups: Array<() => void> = [];
    const observers: Array<() => void> = [];
    const slots: Slot[] = [];

    for (const link of document.querySelectorAll<HTMLAnchorElement>("#arms a[data-arm]")) {
      const arm = link.dataset.arm as Arm | undefined;
      const slot = link.querySelector<HTMLElement>("[data-creature-slot]");
      if (!arm || !slot) continue;
      slots.push({ arm, link, slot, handle: null, hovered: false, hold: 0, timer: 0 });
    }

    const mount = (s: Slot) => {
      s.handle ??= mountCreature(s.slot, s.arm, { mode: "card", host: s.link });
      return s.handle;
    };

    // Approach: fetch and mount the creature before the pointer arrives, so it is ready to wake.
    let frame = 0;
    let lastX = 0;
    let lastY = 0;
    const near = () => {
      frame = 0;
      let left = 0;
      for (const s of slots) {
        if (s.handle) continue;
        left += 1;
        const r = s.link.getBoundingClientRect();
        if (lastX > r.left - APPROACH_PX && lastX < r.right + APPROACH_PX && lastY > r.top - APPROACH_PX && lastY < r.bottom + APPROACH_PX) {
          void preloadCreature(s.arm);
          mount(s);
        }
      }
      if (!left) window.removeEventListener("pointermove", onApproach);
    };
    const onApproach = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      lastX = event.clientX;
      lastY = event.clientY;
      if (!frame) frame = requestAnimationFrame(near);
    };
    window.addEventListener("pointermove", onApproach, { passive: true });
    cleanups.push(() => {
      window.removeEventListener("pointermove", onApproach);
      cancelAnimationFrame(frame);
    });

    for (const s of slots) {
      const { link } = s;
      const onEnter = (event: PointerEvent) => {
        if (event.pointerType === "touch") return;
        s.hovered = true;
        const handle = mount(s);
        window.clearTimeout(s.hold);
        s.hold = window.setTimeout(() => {
          s.hold = 0;
          if (s.hovered) handle.wake();
        }, HOLD_MS);
      };
      // After a focus rest, moving the pointer over the card wakes it again.
      const onMove = (event: PointerEvent) => {
        if (event.pointerType === "touch" || !s.hovered || s.hold || !s.handle) return;
        window.clearTimeout(s.timer);
        if (!s.handle.awake) s.handle.wake();
      };
      const onLeave = (event: PointerEvent) => {
        if (event.pointerType === "touch") return;
        s.hovered = false;
        window.clearTimeout(s.hold);
        s.hold = 0;
        if (!link.matches(":focus-visible")) {
          s.handle?.rest();
          return;
        }
        // Still focused: back to the focus point, with a fresh five-second window.
        const handle = s.handle;
        if (!handle) return;
        handle.wakeAtFocus();
        window.clearTimeout(s.timer);
        s.timer = window.setTimeout(() => {
          if (!s.hovered) handle.rest();
        }, FOCUS_MS);
      };
      // Keyboard focus wakes it at once (no hold: the grid also appears at once), as if the
      // pointer rested at the creature's focus point, for five seconds.
      const onFocus = () => {
        if (!link.matches(":focus-visible")) return;
        const handle = mount(s);
        handle.wakeAtFocus();
        window.clearTimeout(s.timer);
        s.timer = window.setTimeout(() => {
          if (!s.hovered) handle.rest();
        }, FOCUS_MS);
      };
      const onBlur = () => {
        window.clearTimeout(s.timer);
        if (!s.hovered) s.handle?.rest();
      };
      link.addEventListener("pointerenter", onEnter);
      link.addEventListener("pointermove", onMove, { passive: true });
      link.addEventListener("pointerleave", onLeave);
      link.addEventListener("focus", onFocus);
      link.addEventListener("blur", onBlur);

      // Touch: the battery is spent once. The first time the card is mostly in view after the
      // visitor has scrolled or touched the page, the creature comes alive briefly, then rests.
      // Waiting for that first gesture keeps the page load itself free of WebGL work.
      // Reduced motion keeps the still.
      let shown = false;
      const seen = new IntersectionObserver(
        ([entry]) => {
          if (shown || fine.matches || reduce.matches || !entry?.isIntersecting || entry.intersectionRatio < 0.6) return;
          shown = true;
          seen.disconnect();
          const handle = mount(s);
          handle.wakeAtFocus();
          window.clearTimeout(s.timer);
          s.timer = window.setTimeout(() => handle.rest(), SHOW_MS);
        },
        { threshold: [0, 0.6] },
      );
      observers.push(() => seen.observe(link));

      cleanups.push(() => {
        link.removeEventListener("pointerenter", onEnter);
        link.removeEventListener("pointermove", onMove);
        link.removeEventListener("pointerleave", onLeave);
        link.removeEventListener("focus", onFocus);
        link.removeEventListener("blur", onBlur);
        seen.disconnect();
        window.clearTimeout(s.hold);
        window.clearTimeout(s.timer);
        s.handle?.destroy();
        s.handle = null;
      });
    }

    // The touch showings start watching only after the first scroll or touch.
    const firstGesture = () => {
      window.removeEventListener("scroll", firstGesture);
      window.removeEventListener("touchstart", firstGesture);
      for (const observe of observers) observe();
    };
    window.addEventListener("scroll", firstGesture, { passive: true, once: true });
    window.addEventListener("touchstart", firstGesture, { passive: true, once: true });
    cleanups.push(() => {
      window.removeEventListener("scroll", firstGesture);
      window.removeEventListener("touchstart", firstGesture);
    });

    return () => {
      for (const cleanup of cleanups) cleanup();
    };
  }, []);

  return null;
}
