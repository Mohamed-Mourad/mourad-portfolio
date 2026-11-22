"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { readAccents, touch, type HeroSignals } from "@morad/three/signals";
import type { ArmId } from "./arms";

gsap.registerPlugin(useGSAP, CustomEase);
// The same curves as the CSS tokens in @morad/ui/tokens.css.
CustomEase.create("out", "0.23,1,0.32,1");
CustomEase.create("inOut", "0.77,0,0.175,1");

const ARM_IDS: readonly ArmId[] = ["labs", "studio", "robotics"];
/**
 * How much of an arm's color the light in the name takes while that arm is awake.
 * Yellow is far lighter than the other two, so it needs less to color the light.
 */
const TINT: Record<ArmId, number> = { labs: 0.25, studio: 0.25, robotics: 0.16 };

const isArm = (value: string | undefined): value is ArmId => ARM_IDS.includes(value as ArmId);

/**
 * GSAP-driven motion for the hero: the scrubbed exit, the light taking an
 * arm's color, and the handoff to an arm site. Only mounted when motion is allowed.
 * Spec: docs/design/morad-com/02-motion-spec.md.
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
      const wake = () => touch(signals);
      // The arm colors come from the CSS tokens, so there is one place to change them.
      const accents = readAccents();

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
        signals.strength = 1 - 0.45 * progress;
        wake();
      };
      const onScroll = () => {
        if (!queued) queued = requestAnimationFrame(applyScroll);
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
      applyScroll();

      // The light in the name takes the color of the arm being pointed at.
      // Keyboard focus changes it at once: keyboard actions are never animated.
      let current: ArmId | null = null;
      const lightTo = contextSafe((arm: ArmId | null, instant = false) => {
        if (arm === current) return;
        current = arm;
        // In over 400 ms, out over 240 ms: like everything else here, leaving is quicker.
        const duration = instant ? 0 : arm ? 0.4 : 0.24;
        const tween = { ease: "out", overwrite: "auto" as const, onUpdate: wake };
        if (arm) {
          const [tintR, tintG, tintB] = accents[arm];
          // From rest, take the color at once so the light never passes through a muddy mix.
          gsap.to(signals, { tintR, tintG, tintB, ...tween, duration: signals.tintAmt < 0.02 ? 0 : duration });
        }
        gsap.to(signals, { tintAmt: arm ? TINT[arm] : 0, duration, ...tween });
        wake();
      });
      // Resolved from the list item, so the gap between the link and its grid border counts too.
      const armOf = (target: EventTarget | null): ArmId | null => {
        const item = target instanceof Element ? target.closest("li") : null;
        const id = item?.querySelector<HTMLElement>("a[data-arm]")?.dataset.arm;
        return isArm(id) ? id : null;
      };
      const onOver = (event: PointerEvent) => {
        if (event.pointerType === "mouse") lightTo(armOf(event.target));
      };
      const onLeave = () => lightTo(null);
      // Touch has no hover: the light answers the press instead.
      const onDown = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") lightTo(armOf(event.target));
      };
      const onUp = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") lightTo(null);
      };
      // Only keyboard focus owns the light. A mouse press also focuses the link, and must not
      // switch off the tint the pointer is holding.
      let focused = false;
      const onFocusIn = (event: FocusEvent) => {
        const visible = event.target instanceof Element && event.target.matches(":focus-visible");
        const arm = visible ? armOf(event.target) : null;
        if (!arm) return;
        focused = true;
        lightTo(arm, true);
      };
      const onFocusOut = () => {
        if (!focused) return;
        focused = false;
        lightTo(null, true);
      };
      hero.addEventListener("pointerover", onOver);
      hero.addEventListener("pointerleave", onLeave);
      hero.addEventListener("pointerdown", onDown);
      hero.addEventListener("pointerup", onUp);
      hero.addEventListener("pointercancel", onUp);
      hero.addEventListener("focusin", onFocusIn);
      hero.addEventListener("focusout", onFocusOut);

      // Handoff to an arm site. The link's own navigation is never delayed or intercepted:
      // the card's color opens out from the card to fill the screen while the next page loads.
      const curtain = hero.querySelector<HTMLElement>("[data-curtain]");
      const faders = hero.querySelectorAll("[data-fade]");
      let reset = 0;
      const clear = contextSafe((fade: boolean) => {
        window.clearTimeout(reset);
        if (curtain) {
          gsap.killTweensOf(curtain);
          if (fade) gsap.to(curtain, { autoAlpha: 0, duration: 0.2, ease: "out" });
          else gsap.set(curtain, { autoAlpha: 0 });
        }
        gsap.killTweensOf(faders);
        gsap.set(faders, { clearProps: "opacity" });
        current = "labs";
        lightTo(null, true);
      });
      const onClick = contextSafe((event: MouseEvent) => {
        const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[data-arm]") : null;
        const arm = link?.dataset.arm;
        const shell = link?.getBoundingClientRect();
        if (!link || !curtain || !shell || !isArm(arm)) return;
        // Keyboard activation (detail 0) and modified clicks get no curtain.
        if (event.defaultPrevented || event.button !== 0 || event.detail === 0) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (gsap.isTweening(curtain)) return;
        const right = window.innerWidth - shell.right;
        const bottom = window.innerHeight - shell.bottom;
        // A quarter of the arm's color over the wall: the arm's light, not a flood of it.
        curtain.style.backgroundColor = `color-mix(in srgb, var(--${arm}) 22%, var(--bg-0))`;
        gsap.fromTo(
          curtain,
          { autoAlpha: 1, clipPath: `inset(${shell.top}px ${right}px ${bottom}px ${shell.left}px)` },
          { clipPath: "inset(0px 0px 0px 0px)", duration: 0.48, ease: "inOut" },
        );
        gsap.to(faders, { opacity: 0, duration: 0.2, ease: "out" });
        gsap.to(signals, { tintAmt: TINT[arm], duration: 0.4, ease: "out", overwrite: "auto", onUpdate: wake });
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
        hero.removeEventListener("pointerover", onOver);
        hero.removeEventListener("pointerleave", onLeave);
        hero.removeEventListener("pointerdown", onDown);
        hero.removeEventListener("pointerup", onUp);
        hero.removeEventListener("pointercancel", onUp);
        hero.removeEventListener("focusin", onFocusIn);
        hero.removeEventListener("focusout", onFocusOut);
        hero.removeEventListener("click", onClick);
        window.removeEventListener("pageshow", onPageShow);
        signals.strength = 1;
        signals.tintAmt = 0;
        wake();
      };
    });

    return () => mm.revert();
  });

  return null;
}
