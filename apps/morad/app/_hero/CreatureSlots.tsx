"use client";

import { useEffect } from "react";
import { canRunCreatures, motionState, mountCreature, onMotionChange, type Arm, type CreatureHandle } from "@morad/creatures";

/*
  Brings each card's world to life. Spec: docs/design/morad-com/06-creature-worlds.md
  (sections 2, 4 and 7), and 05-creatures-in-cards.md where 06 says it still holds.

  Loaded after the hero's entrance and idle, with GridBorders. It holds no creature code itself.
  The first card in view is mounted on the first idle callback after that; the others as they
  come near the viewport. From then on the engine runs each creature (roaming at 30 fps while
  its card is in view, paused off screen, asleep on touch after 20 s without a gesture); this
  file only wakes a creature while its card is hovered or keyboard-focused.
  Under reduced motion nothing mounts until a card is approached or focused, and on touch never:
  the still is the reduced-motion world.
*/

/** The grid ripple leads; the creature answers one ripple rise later (05, section 3). */
const HOLD_MS = 140;
/** Keyboard focus keeps a creature awake this long, like the grid's shimmer (WCAG 2.2.2). */
const FOCUS_MS = 5000;
/** How near the viewport a card must come for its creature to be mounted. */
const NEAR_PX = 200;
/** Reduced motion: how near the pointer must come to a card for its creature to be mounted. */
const APPROACH_PX = 160;

type Slot = {
  arm: Arm;
  link: HTMLAnchorElement;
  world: HTMLElement;
  band: HTMLElement;
  handle: CreatureHandle | null;
  hovered: boolean;
  hold: number;
  timer: number;
};

export function CreatureSlots() {
  useEffect(() => {
    if (!canRunCreatures()) return;
    // While the page's motion is stopped (06, after founder review) nothing mounts: the still is
    // the centre pose. Play mounts them as usual.
    const setup = () => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
      const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
      if (reduce.matches && !fine.matches) return () => undefined;
      const cleanups: Array<() => void> = [];
      const slots: Slot[] = [];

      for (const link of document.querySelectorAll<HTMLAnchorElement>("#arms a[data-arm]")) {
        const arm = link.dataset.arm as Arm | undefined;
        const world = link.querySelector<HTMLElement>("[data-creature-world]");
        const band = link.querySelector<HTMLElement>("[data-creature-slot]");
        if (!arm || !world || !band) continue;
        slots.push({ arm, link, world, band, handle: null, hovered: false, hold: 0, timer: 0 });
      }

      const mount = (s: Slot) => {
        s.handle ??= mountCreature(s.world, s.arm, { mode: "card", host: s.link, band: s.band });
        return s.handle;
      };

      if (!reduce.matches) {
        // The first card in view, on the first idle moment; then each card as it nears the viewport.
        const near = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (!entry.isIntersecting) continue;
              const s = slots.find((x) => x.link === entry.target);
              if (s) mount(s);
              near.unobserve(entry.target);
            }
          },
          { rootMargin: `${NEAR_PX}px 0px` },
        );
        const start = () => {
          const inView = slots.find((s) => {
            const r = s.link.getBoundingClientRect();
            return r.top < window.innerHeight && r.bottom > 0;
          });
          if (inView) mount(inView);
          for (const s of slots) if (!s.handle) near.observe(s.link);
        };
        let idle = 0;
        let timer = 0;
        const schedule = () => {
          if (typeof window.requestIdleCallback === "function") idle = window.requestIdleCallback(start, { timeout: 2000 });
          else timer = window.setTimeout(start, 200);
        };
        // Touch: a card roams only when 60% of it is in view, which on a phone's first screen it is
        // not, so nothing is mounted before the visitor first scrolls or touches the page: the load
        // itself does no WebGL work (06, section 7).
        const firstGesture = () => {
          window.removeEventListener("scroll", firstGesture);
          window.removeEventListener("touchstart", firstGesture);
          schedule();
        };
        if (fine.matches) schedule();
        else {
          window.addEventListener("scroll", firstGesture, { passive: true });
          window.addEventListener("touchstart", firstGesture, { passive: true });
        }
        cleanups.push(() => {
          if (idle) window.cancelIdleCallback(idle);
          window.clearTimeout(timer);
          window.removeEventListener("scroll", firstGesture);
          window.removeEventListener("touchstart", firstGesture);
          near.disconnect();
        });
      } else {
        // Reduced motion: mount only when a card is approached (one frame per change from then on).
        let frame = 0;
        let lastX = 0;
        let lastY = 0;
        const check = () => {
          frame = 0;
          for (const s of slots) {
            if (s.handle) continue;
            const r = s.link.getBoundingClientRect();
            if (lastX > r.left - APPROACH_PX && lastX < r.right + APPROACH_PX && lastY > r.top - APPROACH_PX && lastY < r.bottom + APPROACH_PX) mount(s);
          }
        };
        const onApproach = (event: PointerEvent) => {
          if (event.pointerType === "touch") return;
          lastX = event.clientX;
          lastY = event.clientY;
          if (!frame) frame = requestAnimationFrame(check);
        };
        window.addEventListener("pointermove", onApproach, { passive: true });
        cleanups.push(() => {
          window.removeEventListener("pointermove", onApproach);
          cancelAnimationFrame(frame);
        });
      }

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
        // After a focus window lapses, moving the pointer over the card wakes it again.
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
          const handle = s.handle;
          if (!handle) return;
          if (!link.matches(":focus-visible")) {
            handle.rest();
            return;
          }
          // Still focused: back to the focus point, with a fresh five-second window.
          handle.wakeAtFocus();
          window.clearTimeout(s.timer);
          s.timer = window.setTimeout(() => {
            if (!s.hovered) handle.rest();
          }, FOCUS_MS);
        };
        // Keyboard focus wakes it at once (no hold: the grid also appears at once), as if the
        // pointer rested at the creature's focus point, for five seconds; then it roams again.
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
        cleanups.push(() => {
          link.removeEventListener("pointerenter", onEnter);
          link.removeEventListener("pointermove", onMove);
          link.removeEventListener("pointerleave", onLeave);
          link.removeEventListener("focus", onFocus);
          link.removeEventListener("blur", onBlur);
          window.clearTimeout(s.hold);
          window.clearTimeout(s.timer);
          s.handle?.destroy();
          s.handle = null;
        });
      }

      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    };
    let teardown: (() => void) | null = null;
    if (motionState() === "playing") teardown = setup();
    const unsubscribe = onMotionChange((m) => {
      if (m === "playing" && !teardown) teardown = setup();
    });
    return () => {
      unsubscribe();
      teardown?.();
    };
  }, []);

  return null;
}
