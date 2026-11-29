"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { createHeroSignals, touch } from "@mourad/three/signals";
import styles from "./Hero.module.css";

const SceneMount = dynamic(() => import("./SceneMount").then((m) => m.SceneMount), { ssr: false });
const HeroMotion = dynamic(() => import("./HeroMotion").then((m) => m.HeroMotion), { ssr: false });
const GridBorders = dynamic(() => import("./GridBorders").then((m) => m.GridBorders), { ssr: false });
const WorksMount = dynamic(() => import("./WorksMount").then((m) => m.WorksMount), { ssr: false });

/** The scripted entrance ends at 1180 ms. Nothing here starts before it has. */
const EARLIEST_LIVE_MS = 1200;

/**
 * Whether this device gets the live WebGL scene. Phones and tablets do not: the still is
 * sharper than a texture on a dense screen, and the download and battery are not worth a shimmer.
 */
function wantsScene(): boolean {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return false;
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  if (nav.connection?.saveData) return false;
  if (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 2) return false;
  try {
    const probe = document.createElement("canvas");
    const context = probe.getContext("webgl2") ?? probe.getContext("webgl");
    if (!context) return false;
    // Give the probe's context back straight away; browsers cap how many a page may hold.
    context.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    return false;
  }
  return true;
}

/**
 * Everything on the hero that needs the browser: it measures the layout for the scene,
 * tracks the pointer, and loads the WebGL and motion chunks after the page is idle.
 * With reduced motion it loads nothing: the still is the hero. On touch devices, with
 * Save-Data, low memory or no WebGL, it loads the motion but not the scene.
 */
export function HeroIslands() {
  const [signals] = useState(createHeroSignals);
  const [scene, setScene] = useState(false);
  const [motion, setMotion] = useState(false);
  // The card borders load for everyone, including reduced motion, where they hold still.
  const [borders, setBorders] = useState(false);
  // The works load on every device, touch included, unless reduced motion is on (09-the-works.md, section 8).
  const [works, setWorks] = useState(false);
  const [running, setRunning] = useState(true);
  const origin = useRef({ left: 0, top: 0, clientX: 0, clientY: 0 });

  useEffect(() => {
    const hero = document.getElementById("hero");
    if (!hero) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

    const measure = () => {
      const box = hero.getBoundingClientRect();
      const mark = hero.querySelector("[data-wordmark]")?.getBoundingClientRect();
      const cards = Array.from(hero.querySelectorAll("a[data-arm]"), (el) => el.getBoundingClientRect());
      origin.current.left = box.left + window.scrollX;
      origin.current.top = box.top + window.scrollY;
      if (mark) {
        signals.rectX = mark.left - box.left;
        signals.rectY = mark.top - box.top;
        signals.rectW = mark.width;
        signals.rectH = mark.height;
      }
      const first = cards[0];
      if (first) signals.cardsY = first.top - box.top;
      signals.layoutVersion += 1;
      touch(signals);
    };

    let frame = 0;
    const scheduleMeasure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    const resize = new ResizeObserver(scheduleMeasure);
    resize.observe(hero);
    void document.fonts.ready.then(scheduleMeasure);

    // The pointer is kept in page space, so the light stays under a still mouse while scrolling.
    const place = () => {
      signals.pointerX = origin.current.clientX + window.scrollX - origin.current.left;
      signals.pointerY = origin.current.clientY + window.scrollY - origin.current.top;
      touch(signals);
    };
    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      origin.current.clientX = event.clientX;
      origin.current.clientY = event.clientY;
      signals.hasPointer = true;
      signals.pointerActive = true;
      place();
    };
    // When the pointer leaves the window, the light in the name goes back to rest.
    const onGone = () => {
      signals.pointerActive = false;
      touch(signals);
    };
    document.documentElement.addEventListener("pointerleave", onGone);
    window.addEventListener("blur", onGone);
    const onScroll = () => {
      if (signals.hasPointer) place();
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });

    // Nothing runs while it cannot be seen.
    let onScreen = true;
    const sync = () => setRunning(onScreen && document.visibilityState === "visible");
    const seen = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? true;
      sync();
    });
    seen.observe(hero);
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("pageshow", sync);

    let idle = 0;
    let timer = 0;
    const start = () => {
      window.clearTimeout(timer);
      if (reduce.matches) {
        hero.removeAttribute("data-live");
        setMotion(false);
        setScene(false);
        setBorders(true);
        return;
      }
      const picked = wantsScene();
      const go = () => {
        setMotion(true);
        setScene(picked);
        setBorders(true);
        setWorks(true);
      };
      timer = window.setTimeout(
        () => {
          if ("requestIdleCallback" in window) idle = window.requestIdleCallback(go, { timeout: 1500 });
          else go();
        },
        Math.max(0, EARLIEST_LIVE_MS - performance.now()),
      );
    };
    start();
    reduce.addEventListener("change", start);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      if (idle && "cancelIdleCallback" in window) window.cancelIdleCallback(idle);
      resize.disconnect();
      seen.disconnect();
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("scroll", onScroll);
      document.documentElement.removeEventListener("pointerleave", onGone);
      window.removeEventListener("blur", onGone);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pageshow", sync);
      reduce.removeEventListener("change", start);
      hero.removeAttribute("data-live");
    };
  }, [signals]);

  // Coming back on screen or to the tab: draw once, in case anything changed while paused.
  useEffect(() => {
    if (running) touch(signals);
  }, [running, signals]);

  const onReady = useCallback(() => {
    document.getElementById("hero")?.setAttribute("data-live", "");
  }, []);

  const onFail = useCallback(() => {
    document.getElementById("hero")?.removeAttribute("data-live");
    // Let the canvas fade out before it is removed. The still is underneath.
    window.setTimeout(() => setScene(false), 450);
  }, []);

  return (
    <>
      {scene ? (
        <div className={styles.live}>
          <SceneMount signals={signals} running={running} onReady={onReady} onFail={onFail} />
        </div>
      ) : null}
      {motion ? <HeroMotion signals={signals} /> : null}
      {borders ? <GridBorders /> : null}
      {works ? <WorksMount /> : null}
    </>
  );
}
