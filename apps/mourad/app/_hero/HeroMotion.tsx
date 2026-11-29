"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { touch, type HeroSignals } from "@mourad/three/signals";
import type { ArmId } from "./arms";

gsap.registerPlugin(useGSAP, CustomEase);
// The same curves as the CSS tokens in @mourad/ui/tokens.css.
CustomEase.create("out", "0.23,1,0.32,1");
CustomEase.create("inOut", "0.77,0,0.175,1");

const ARM_IDS: readonly ArmId[] = ["labs", "studio", "robotics"];
const isArm = (value: string | undefined): value is ArmId => ARM_IDS.includes(value as ArmId);

/**
 * Motion for the hero that needs script: the light receding as the page scrolls, and the
 * handoff to an arm site. Only mounted when motion is allowed. The name's light never
 * changes color: an arm's color belongs to its dot, its grid border and its own card.
 * Spec: docs/design/mourad-com/02-motion-spec.md and 04-hero-revision.md.
 */
export function HeroMotion({ signals }: { signals: HeroSignals }) {
  useGSAP(() => {
    const hero = document.getElementById("hero");
    if (!hero) return;
    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", (context) => {
      // Handlers that create tweens later are registered with THIS matchMedia context, so its
      // revert cleans them up. Mixing in the outer useGSAP context makes the two contexts
      // contain each other, and reverting then recurses forever.
      // (context.add(null, fn) returns a context-safe version of fn without running it.)
      const wrap = context.add as unknown as (name: null, handler: unknown) => unknown;
      const contextSafe = <T extends (...args: never[]) => unknown>(handler: T): T =>
        wrap.call(context, null, handler) as T;

      // Hero exit: as the page scrolls, the statement clears the way for the cards and the
      // light recedes. Two values mapped straight from the scroll position, at most once per
      // frame and only while scrolling. No scroll library: one that runs a loop every frame
      // would keep the page busy at rest, and this page must be idle when nothing moves.
      const statement = hero.querySelector<HTMLElement>("[data-statement]");
      let queued = 0;
      const applyScroll = () => {
        queued = 0;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const progress = max > 8 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
        // The statement stays fully legible: it is still on screen when the scroll ends.
        if (statement) statement.style.translate = `0 ${(-28 * progress).toFixed(2)}px`;
        // The light recedes only slightly: the name is still on screen when the cards are in
        // full view, and it must still be the brightest thing there.
        signals.strength = 1 - 0.12 * progress;
        touch(signals);
      };
      const onScroll = () => {
        if (!queued) queued = requestAnimationFrame(applyScroll);
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
      applyScroll();

      // Handoff to an arm site. The link's own navigation is never delayed or intercepted:
      // the wall, lit in the arm's color, opens out from the card to fill the screen while
      // the next page loads.
      const curtain = hero.querySelector<HTMLElement>("[data-curtain]");
      const faders = hero.querySelectorAll("[data-fade]");
      let reset = 0;
      const clear = contextSafe((fade: boolean) => {
        window.clearTimeout(reset);
        if (curtain) {
          gsap.killTweensOf(curtain);
          const done = () => curtain.style.removeProperty("--arm");
          if (fade) gsap.to(curtain, { autoAlpha: 0, duration: 0.2, ease: "out", onComplete: done });
          else {
            gsap.set(curtain, { autoAlpha: 0 });
            done();
          }
        }
        gsap.killTweensOf(faders);
        gsap.set(faders, { clearProps: "opacity" });
      });
      const onClick = contextSafe((event: MouseEvent) => {
        const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[data-arm]") : null;
        const arm = link?.dataset.arm;
        const box = link?.getBoundingClientRect();
        if (!link || !curtain || !box || !isArm(arm)) return;
        // Keyboard activation (detail 0) and modified clicks get no curtain.
        if (event.defaultPrevented || event.button !== 0 || event.detail === 0) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (gsap.isTweening(curtain)) return;
        const right = window.innerWidth - box.right;
        const bottom = window.innerHeight - box.bottom;
        // The curtain's bars take the arm's color from this property (see .curtain in the CSS).
        curtain.style.setProperty("--arm", `var(--${arm})`);
        gsap.fromTo(
          curtain,
          { autoAlpha: 1, clipPath: `inset(${box.top}px ${right}px ${bottom}px ${box.left}px)` },
          { clipPath: "inset(0px 0px 0px 0px)", duration: 0.48, ease: "inOut" },
        );
        gsap.to(faders, { opacity: 0, duration: 0.2, ease: "out" });
        // If the navigation never commits, give the page back.
        reset = window.setTimeout(() => clear(true), 1200);
      });
      const onPageShow = (event: PageTransitionEvent) => {
        if (event.persisted) clear(false);
      };
      hero.addEventListener("click", onClick);
      window.addEventListener("pageshow", onPageShow);

      return () => {
        window.clearTimeout(reset);
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
        cancelAnimationFrame(queued);
        if (statement) statement.style.translate = "";
        hero.removeEventListener("click", onClick);
        window.removeEventListener("pageshow", onPageShow);
        signals.strength = 1;
        touch(signals);
      };
    });

    return () => mm.revert();
  });

  return null;
}
