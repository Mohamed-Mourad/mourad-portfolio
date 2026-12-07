"use client";

import { useEffect, useRef } from "react";
import { HOLD_MS } from "@mourad/ui/press";

/**
 * News's one island (16-home-v2.md, section 4.1). The board is server-rendered with the newest
 * item previewed. This moves the preview (data-on on the row, its bento and its ruler stem) to the
 * row being pointed at or focused, and keeps it there until another row is chosen, so the preview
 * never flickers back as the pointer crosses the gaps. It renders nothing. (The arm filter was
 * removed on 5 Dec 2026: each row names its arm.)
 */
export function NewsControls({ board }: { board: string }) {
  const active = useRef(0);

  useEffect(() => {
    const root = document.getElementById(board);
    if (!root) return;
    const show = (i: number) => {
      if (i === active.current) return;
      active.current = i;
      for (const el of root.querySelectorAll<HTMLElement>("[data-i]")) el.toggleAttribute("data-on", Number(el.dataset.i) === i);
    };
    const pick = (e: Event) => {
      const row = (e.target as HTMLElement).closest<HTMLElement>("li[data-i]");
      if (row && root.contains(row)) show(Number(row.dataset.i));
    };
    root.addEventListener("pointerover", pick);
    root.addEventListener("focusin", pick);

    /*
      Touch (21-touch-press.md, section 5), as on the hero cards: a finger held on a row, swipes
      included, develops its engraved image into the real one until the finger lifts. Touch events,
      because a scroll never cancels them. The mouse never fires them, so desktop is unchanged.
    */
    let held: HTMLElement | null = null;
    let holdTimer = 0;
    const release = () => {
      window.clearTimeout(holdTimer);
      holdTimer = 0;
      held?.removeAttribute("data-pressed");
      held = null;
    };
    const onTouchStart = (e: TouchEvent) => {
      release();
      if (e.touches.length !== 1) return;
      const row = (e.target as HTMLElement).closest<HTMLElement>("li[data-i]");
      if (!row || !root.contains(row)) return;
      holdTimer = window.setTimeout(() => {
        holdTimer = 0;
        held = row;
        row.setAttribute("data-pressed", "");
      }, HOLD_MS);
    };
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) release();
    };
    root.addEventListener("touchstart", onTouchStart, { passive: true });
    root.addEventListener("touchend", release, { passive: true });
    root.addEventListener("touchcancel", release, { passive: true });
    window.addEventListener("pageshow", onPageShow);
    return () => {
      release();
      root.removeEventListener("touchstart", onTouchStart);
      root.removeEventListener("touchend", release);
      root.removeEventListener("touchcancel", release);
      window.removeEventListener("pageshow", onPageShow);
      root.removeEventListener("pointerover", pick);
      root.removeEventListener("focusin", pick);
    };
  }, [board]);

  return null;
}
