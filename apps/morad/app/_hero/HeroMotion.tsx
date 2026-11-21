"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import type { HeroSignals } from "@morad/three/signals";
import type { ArmId } from "./arms";

gsap.registerPlugin(useGSAP, ScrollTrigger, CustomEase);
// The same curves as the CSS tokens in @morad/ui/tokens.css.
CustomEase.create("out", "0.23,1,0.32,1");
CustomEase.create("inOut", "0.77,0,0.175,1");

type GelKey = "gel0" | "gel1" | "gel2";
const ARM: Record<ArmId, { gel: GelKey; rgb: [number, number, number]; css: string }> = {
  labs: { gel: "gel0", rgb: [0.184, 0.42, 1], css: "var(--labs)" },
  studio: { gel: "gel1", rgb: [1, 0.416, 0.302], css: "var(--studio)" },
  robotics: { gel: "gel2", rgb: [1, 0.824, 0.122], css: "var(--robotics)" },
};
const ARM_IDS = Object.keys(ARM) as ArmId[];

const isArm = (value: string | undefined): value is ArmId => value !== undefined && value in ARM;

/**
 * GSAP-driven motion for the live hero: smooth scroll, the scrubbed exit, the light taking an
 * arm's color, and the handoff to an arm site. Only mounted when motion is allowed.
 * Spec: docs/design/morad-com/02-motion-spec.md.
 */
export function HeroMotion({ signals }: { signals: HeroSignals }) {
  useGSAP((_context, contextSafe) => {
    const hero = document.getElementById("hero");
    if (!hero || !contextSafe) return;
    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      // One requestAnimationFrame loop for the page: Lenis runs on GSAP's ticker.
      const lenis = new Lenis({ autoRaf: false });
      lenis.on("scroll", ScrollTrigger.update);
      const raf = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);

      // Hero exit: the statement falls behind the cards and the light recedes.
      // Only where the page actually scrolls; on phones the whole hero fits one screen.
      if (ScrollTrigger.maxScroll(window) > 8) {
        const exit = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: hero, start: "top top", end: "max", scrub: true },
        });
        // The statement stays fully legible: it only falls behind the cards a little.
        exit.to(hero.querySelector("[data-statement]"), { y: -28 }, 0);
        exit.to(signals, { strength: 0.55 }, 0);
      }

      // The light in the name takes the color of the arm being pointed at.
      let current: ArmId | null = null;
      const lightTo = contextSafe((arm: ArmId | null) => {
        if (arm === current) return;
        current = arm;
        if (arm) {
          const [tintR, tintG, tintB] = ARM[arm].rgb;
          // From rest, take the color at once so the light never passes through a muddy mix.
          gsap.to(signals, {
            tintR,
            tintG,
            tintB,
            duration: signals.tintAmt < 0.02 ? 0 : 0.4,
            ease: "out",
            overwrite: "auto",
          });
        }
        gsap.to(signals, { tintAmt: arm ? 0.35 : 0, duration: 0.4, ease: "out", overwrite: "auto" });
        for (const id of ARM_IDS) {
          gsap.to(signals, { [ARM[id].gel]: id === arm ? 1 : 0, duration: 0.4, ease: "out", overwrite: "auto" });
        }
      });
      const armOf = (target: EventTarget | null): ArmId | null => {
        const id = target instanceof Element ? target.closest<HTMLElement>("a[data-arm]")?.dataset.arm : undefined;
        return isArm(id) ? id : null;
      };
      const onOver = (event: PointerEvent) => {
        if (event.pointerType === "mouse") lightTo(armOf(event.target));
      };
      const onLeave = () => lightTo(null);
      const onFocusIn = (event: FocusEvent) => {
        const arm = armOf(event.target);
        if (arm && event.target instanceof Element && event.target.matches(":focus-visible")) lightTo(arm);
      };
      hero.addEventListener("pointerover", onOver);
      hero.addEventListener("pointerleave", onLeave);
      hero.addEventListener("focusin", onFocusIn);
      hero.addEventListener("focusout", onLeave);

      // Handoff to an arm site. The link's own navigation is never delayed or intercepted:
      // the card's color grows to fill the screen while the browser loads the next page.
      const curtain = hero.querySelector<HTMLElement>("[data-curtain]");
      let reset = 0;
      const clear = contextSafe(() => {
        window.clearTimeout(reset);
        if (curtain) gsap.set(curtain, { autoAlpha: 0 });
        gsap.set(hero.querySelectorAll("[data-fade]"), { clearProps: "opacity" });
      });
      const onClick = contextSafe((event: MouseEvent) => {
        const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[data-arm]") : null;
        const arm = link?.dataset.arm;
        const shell = link?.querySelector("[data-shell]")?.getBoundingClientRect();
        if (!link || !curtain || !shell || !isArm(arm)) return;
        // Keyboard activation (detail 0) and modified clicks get no curtain.
        if (event.defaultPrevented || event.button !== 0 || event.detail === 0) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        curtain.style.backgroundColor = ARM[arm].css;
        gsap.fromTo(
          curtain,
          {
            autoAlpha: 1,
            x: shell.left,
            y: shell.top,
            scaleX: shell.width / window.innerWidth,
            scaleY: shell.height / window.innerHeight,
          },
          { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: 0.48, ease: "inOut" },
        );
        gsap.to(hero.querySelectorAll("[data-fade]"), { opacity: 0, duration: 0.2, ease: "out" });
        // If the navigation never commits, give the page back.
        reset = window.setTimeout(clear, 4000);
      });
      const onPageShow = (event: PageTransitionEvent) => {
        if (event.persisted) clear();
      };
      hero.addEventListener("click", onClick);
      window.addEventListener("pageshow", onPageShow);

      return () => {
        window.clearTimeout(reset);
        hero.removeEventListener("pointerover", onOver);
        hero.removeEventListener("pointerleave", onLeave);
        hero.removeEventListener("focusin", onFocusIn);
        hero.removeEventListener("focusout", onLeave);
        hero.removeEventListener("click", onClick);
        window.removeEventListener("pageshow", onPageShow);
        gsap.ticker.remove(raf);
        lenis.destroy();
        signals.strength = 1;
        signals.tintAmt = 0;
        signals.gel0 = 0;
        signals.gel1 = 0;
        signals.gel2 = 0;
      };
    });

    return () => mm.revert();
  });

  return null;
}
