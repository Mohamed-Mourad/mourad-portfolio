"use client";

import { useEffect } from "react";
import { joinMotion, motionChanged } from "@mourad/render/motion";
import { WORDMARK_STEMS } from "@mourad/ui/wordmark";
import { mountWorks, type WorksArm, type WorksHandle } from "@mourad/works";

/**
 * The works, live: one scene per arm card (docs/design/mourad-com/09-the-works.md). Loaded by
 * HeroIslands in its own chunk after the hero's entrance, on every device, unless reduced motion
 * is on. Renders nothing itself: it mounts a canvas pair into each card's works band and joins
 * the page's Stop motion control. A card that cannot play keeps its still.
 */
export function WorksMount() {
  useEffect(() => {
    const list = document.getElementById("arms");
    if (!list) return;
    list.setAttribute("data-works-mounted", "");
    const wordmark = document.querySelector("[data-wordmark]");
    const handles: WorksHandle[] = [];
    let gone = false;
    for (const card of list.querySelectorAll<HTMLElement>("a[data-arm]")) {
      const arm = card.dataset.arm as WorksArm;
      mountWorks(card, arm, { joinMotion, motionChanged }, { stems: WORDMARK_STEMS, wordmark })
        .then((h) => (gone ? h.destroy() : handles.push(h)))
        .catch(() => {
          /* no WebGL2 or a failed program: the band keeps its still (data-works-failed) */
        });
    }
    return () => {
      gone = true;
      for (const h of handles) h.destroy();
    };
  }, []);
  return null;
}
