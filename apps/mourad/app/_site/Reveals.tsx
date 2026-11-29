"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { onMotionChange, motionState } from "@mourad/render/motion";

/**
 * One IntersectionObserver for the page: each [data-reveal-item] is marked data-revealed the
 * first time it is 15% in view (globals.css does the rest), and [data-light-once] elements get
 * data-lit for their one-shot light (the arms diagram). It also mirrors the page's motion state
 * onto <html data-page-motion> so CSS can switch motion off when it is not "playing".
 * Spec: docs/design/mourad-com/10-home-below-the-cards.md, section 5.
 */
export function Reveals() {
  // a client navigation brings new sections: observe them too
  const path = usePathname();
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-reveal-live", "");
    const sync = (m: string) => root.setAttribute("data-page-motion", m);
    sync(motionState() === "playing" ? (root.getAttribute("data-page-motion") ?? "playing") : motionState());
    const off = onMotionChange(sync);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement;
          if (el.hasAttribute("data-reveal-item")) el.setAttribute("data-revealed", "");
          if (el.hasAttribute("data-light-once")) el.setAttribute("data-lit", "");
          io.unobserve(el);
        }
      },
      { threshold: 0.15 },
    );
    for (const el of document.querySelectorAll("[data-reveal-item], [data-light-once]")) io.observe(el);
    return () => {
      off();
      io.disconnect();
    };
  }, [path]);
  return null;
}
