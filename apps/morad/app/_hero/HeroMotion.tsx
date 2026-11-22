"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { readAccents, touch, type HeroSignals } from "@morad/three/signals";
import type { ArmId } from "./arms";

gsap.registerPlugin(useGSAP, ScrollTrigger, CustomEase);
// The same curves as the CSS tokens in @morad/ui/tokens.css.
CustomEase.create("out", "0.23,1,0.32,1");
CustomEase.create("inOut", "0.77,0,0.175,1");

type GelKey = "gel0" | "gel1" | "gel2";
const GEL: Record<ArmId, GelKey> = { labs: "gel0", studio: "gel1", robotics: "gel2" };
const ARM_IDS = Object.keys(GEL) as ArmId[];

const isArm = (value: string | undefined): value is ArmId => value !== undefined && value in GEL;

/**
 * GSAP-driven motion for the hero: smooth scroll, the scrubbed exit, the light taking an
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

      // One requestAnimationFrame loop for the page: Lenis runs on GSAP's ticker.
      const lenis = new Lenis({ autoRaf: false });
      lenis.on("scroll", ScrollTrigger.update);
      const raf = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);

      // Hero exit: the statement clears the way for the cards and the light recedes.
      // Built only once the page can actually scroll; on phones the hero fits one screen.
      let exit: gsap.core.Timeline | null = null;
      const ensureExit = contextSafe(() => {
        if (exit || ScrollTrigger.maxScroll(window) <= 8) return;
        exit = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: hero, start: "top top", end: "max", scrub: true, onUpdate: wake },
        });
        // The statement stays fully legible: it is still on screen when the scroll ends.
        exit.to(hero.querySelector("[data-statement]"), { y: -28 }, 0);
        exit.to(signals, { strength: 0.55 }, 0);
      });
      ensureExit();
      ScrollTrigger.addEventListener("refresh", ensureExit);

      // The light in the name takes the color of the arm being pointed at.
      // Keyboard focus changes it at once: keyboard actions are never animated.
      let current: ArmId | null = null;
      const lightTo = contextSafe((arm: ArmId | null, instant = false) => {
        if (arm === current) return;
        current = arm;
        const duration = instant ? 0 : 0.4;
        const tween = { ease: "out", overwrite: "auto" as const, onUpdate: wake };
        if (arm) {
          const [tintR, tintG, tintB] = accents[arm];
          // From rest, take the color at once so the light never passes through a muddy mix.
          gsap.to(signals, { tintR, tintG, tintB, ...tween, duration: signals.tintAmt < 0.02 ? 0 : duration });
        }
        gsap.to(signals, { tintAmt: arm ? 0.35 : 0, duration, ...tween });
        for (const id of ARM_IDS) {
          gsap.to(signals, { [GEL[id]]: id === arm ? 1 : 0, duration, ...tween });
        }
        wake();
      });
      // Resolved from the list item, which stays put while its card lifts and straightens.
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
        const shell = link?.querySelector("[data-shell]")?.getBoundingClientRect();
        if (!link || !curtain || !shell || !isArm(arm)) return;
        // Keyboard activation (detail 0) and modified clicks get no curtain.
        if (event.defaultPrevented || event.button !== 0 || event.detail === 0) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (gsap.isTweening(curtain)) return;
        const right = window.innerWidth - shell.right;
        const bottom = window.innerHeight - shell.bottom;
        curtain.style.backgroundColor = `var(--${arm})`;
        gsap.fromTo(
          curtain,
          { autoAlpha: 1, clipPath: `inset(${shell.top}px ${right}px ${bottom}px ${shell.left}px round 20px)` },
          { clipPath: "inset(0px 0px 0px 0px round 0px)", duration: 0.48, ease: "inOut" },
        );
        gsap.to(faders, { opacity: 0, duration: 0.2, ease: "out" });
        gsap.to(signals, { tintAmt: 1, duration: 0.4, ease: "out", overwrite: "auto", onUpdate: wake });
        // If the navigation never commits, give the page back.
        reset = window.setTimeout(() => clear(true), 4000);
      });
      const onPageShow = (event: PageTransitionEvent) => {
        if (event.persisted) clear(false);
      };
      hero.addEventListener("click", onClick);
      window.addEventListener("pageshow", onPageShow);

      return () => {
        window.clearTimeout(reset);
        ScrollTrigger.removeEventListener("refresh", ensureExit);
        hero.removeEventListener("pointerover", onOver);
        hero.removeEventListener("pointerleave", onLeave);
        hero.removeEventListener("pointerdown", onDown);
        hero.removeEventListener("pointerup", onUp);
        hero.removeEventListener("pointercancel", onUp);
        hero.removeEventListener("focusin", onFocusIn);
        hero.removeEventListener("focusout", onFocusOut);
        hero.removeEventListener("click", onClick);
        window.removeEventListener("pageshow", onPageShow);
        gsap.ticker.remove(raf);
        gsap.ticker.lagSmoothing(500, 33);
        lenis.destroy();
        signals.strength = 1;
        signals.tintAmt = 0;
        signals.gel0 = 0;
        signals.gel1 = 0;
        signals.gel2 = 0;
        wake();
      };
    });

    return () => mm.revert();
  });

  return null;
}
