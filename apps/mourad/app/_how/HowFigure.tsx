"use client";

import { useEffect, useRef, useState } from "react";
import type { MountedFigure } from "@mourad/figures";
import { motionState, onMotionChange } from "@mourad/render/motion";
import styles from "./how.module.css";

type Name = "relay" | "platforms" | "workshop";
const NAMES: readonly Name[] = ["relay", "platforms", "workshop"];

/**
 * The How we work figure (16-home-v2.md, section 4.2). It loads its module (the Hairline engine
 * and one figure) once the section is near, joins the page's Stop motion, walks its tour once the
 * first time it is well in view while motion plays, and is linked to the key both ways: a key row
 * pointed at or focused points the figure at that arm, and what the figure reads out lights the
 * matching rows. Platforms is the chosen figure (founder, 4 Dec 2026); in preview builds ?how=relay or
 * ?how=workshop still shows the other two until they are removed.
 */
export function HowFigure({ variants, keyId }: { variants: boolean; keyId: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [readout, setReadout] = useState("rest");

  useEffect(() => {
    const el = host.current;
    const key = document.getElementById(keyId);
    if (!el || !key) return;
    let wanted: Name = "platforms";
    if (variants) {
      const v = new URLSearchParams(window.location.search).get("how");
      if (v && (NAMES as readonly string[]).includes(v)) wanted = v as Name;
    }
    let figure: MountedFigure | null = null;
    let cancelled = false;
    let toured = false;
    const offs: Array<() => void> = [];

    const light = (text: string) => {
      setReadout(text);
      for (const row of key.querySelectorAll<HTMLElement>("[data-arm]")) row.toggleAttribute("data-on", text.includes(row.dataset.arm ?? "-"));
    };

    const start = async () => {
      const lib = await import("@mourad/figures");
      if (cancelled) return;
      lib.setStill(motionState() !== "playing");
      offs.push(onMotionChange((m) => lib.setStill(m !== "playing")));
      figure = await lib.mountFigure(wanted, el, light);
      if (cancelled) figure.destroy();
    };

    // Load when the section is near; walk the tour once, when the figure is well in view and motion plays.
    const near = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          near.disconnect();
          void start();
        }
      },
      { rootMargin: "600px 0px" },
    );
    near.observe(el);
    const seen = new IntersectionObserver(
      (es) => {
        if (!es.some((e) => e.isIntersecting) || toured) return;
        if (motionState() !== "playing" || !figure) return;
        toured = true;
        seen.disconnect();
        figure.tour();
      },
      { threshold: 0.6 },
    );
    seen.observe(el);

    // The key points the figure.
    const rowOf = (t: EventTarget | null) => (t instanceof Element ? t.closest<HTMLElement>("[data-stop]") : null);
    const enter = (e: Event) => {
      const row = rowOf(e.target);
      if (row && figure) figure.point(Number(row.dataset.stop));
    };
    const exit = (e: Event) => {
      const to = (e as FocusEvent | PointerEvent).relatedTarget;
      if (figure && !(to instanceof Node && key.contains(to))) figure.leave();
    };
    key.addEventListener("pointerover", enter);
    key.addEventListener("focusin", enter);
    key.addEventListener("pointerleave", exit);
    key.addEventListener("focusout", exit);

    return () => {
      cancelled = true;
      near.disconnect();
      seen.disconnect();
      offs.forEach((f) => f());
      key.removeEventListener("pointerover", enter);
      key.removeEventListener("focusin", enter);
      key.removeEventListener("pointerleave", exit);
      key.removeEventListener("focusout", exit);
      figure?.destroy();
    };
  }, [variants, keyId]);

  return (
    <div className={styles.figure}>
      <div ref={host} className={styles.stage} />
      <span className={styles.readout} aria-hidden="true">
        {readout}
      </span>
    </div>
  );
}
