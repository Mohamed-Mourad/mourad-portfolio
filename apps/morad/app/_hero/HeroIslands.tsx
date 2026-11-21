"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { createHeroSignals } from "@morad/three/signals";
import styles from "./Hero.module.css";

const SceneMount = dynamic(() => import("./SceneMount").then((m) => m.SceneMount), { ssr: false });
const HeroMotion = dynamic(() => import("./HeroMotion").then((m) => m.HeroMotion), { ssr: false });

/** The scripted entrance ends at 1180 ms. The live scene never starts before it has. */
const EARLIEST_LIVE_MS = 1200;

type Tier = 0 | 1 | 2;

function pickTier(): Tier {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return 0;
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  if (nav.connection?.saveData) return 0;
  if (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 2) return 0;
  try {
    const probe = document.createElement("canvas");
    if (!(probe.getContext("webgl2") ?? probe.getContext("webgl"))) return 0;
  } catch {
    return 0;
  }
  return window.matchMedia("(hover: hover) and (pointer: fine)").matches ? 2 : 1;
}

/**
 * Everything on the hero that needs the browser: it measures the layout for the scene,
 * tracks the pointer, and loads the WebGL and motion chunks after the page is idle.
 * With reduced motion, Save-Data, low memory or no WebGL it loads nothing: the still is the hero.
 */
export function HeroIslands() {
  const [signals] = useState(createHeroSignals);
  const [tier, setTier] = useState<Tier>(0);
  const [mounted, setMounted] = useState(false);
  const [running, setRunning] = useState(true);
  const origin = useRef({ left: 0, top: 0 });

  useEffect(() => {
    const hero = document.getElementById("hero");
    if (!hero) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

    const measure = () => {
      const box = hero.getBoundingClientRect();
      const mark = hero.querySelector("[data-wordmark]")?.getBoundingClientRect();
      const cards = Array.from(hero.querySelectorAll("[data-shell]"), (el) => el.getBoundingClientRect());
      origin.current = { left: box.left + window.scrollX, top: box.top + window.scrollY };
      if (mark) {
        signals.rectX = mark.left - box.left;
        signals.rectY = mark.top - box.top;
        signals.rectW = mark.width;
        signals.rectH = mark.height;
      }
      const [a, b, c] = cards;
      if (a && b && c) {
        signals.cardsY = a.top - box.top;
        // Gels only where the cards sit side by side. Stacked (phones), they are moved off screen.
        const row = Math.abs(a.top - c.top) < 4;
        signals.gelX0 = row ? a.left - box.left + a.width / 2 : -1e5;
        signals.gelX1 = row ? b.left - box.left + b.width / 2 : -1e5;
        signals.gelX2 = row ? c.left - box.left + c.width / 2 : -1e5;
        signals.gelW = Math.max(a.width, 160);
      }
      signals.layoutVersion += 1;
    };

    let frame = 0;
    const scheduleMeasure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    const resize = new ResizeObserver(scheduleMeasure);
    resize.observe(hero);
    void document.fonts.ready.then(scheduleMeasure);

    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      signals.pointerX = event.clientX + window.scrollX - origin.current.left;
      signals.pointerY = event.clientY + window.scrollY - origin.current.top;
      signals.hasPointer = true;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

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
      const picked = pickTier();
      setTier(picked);
      if (picked === 0) {
        hero.removeAttribute("data-live");
        setMounted(false);
        return;
      }
      const wait = Math.max(0, EARLIEST_LIVE_MS - performance.now());
      timer = window.setTimeout(() => {
        if ("requestIdleCallback" in window) {
          idle = window.requestIdleCallback(() => setMounted(true), { timeout: 1500 });
        } else {
          setMounted(true);
        }
      }, wait);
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
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pageshow", sync);
      reduce.removeEventListener("change", start);
      hero.removeAttribute("data-live");
    };
  }, [signals]);

  const onReady = useCallback(() => {
    document.getElementById("hero")?.setAttribute("data-live", "");
  }, []);

  const onFail = useCallback(() => {
    document.getElementById("hero")?.removeAttribute("data-live");
    // Let the canvas fade out before it is removed. The still is underneath.
    window.setTimeout(() => setMounted(false), 450);
  }, []);

  if (tier === 0 || !mounted) return null;

  return (
    <>
      <div className={styles.live}>
        <SceneMount signals={signals} tier={tier} running={running} onReady={onReady} onFail={onFail} />
      </div>
      <HeroMotion signals={signals} />
    </>
  );
}
