"use client";

import { useEffect, useRef } from "react";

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
    return () => {
      root.removeEventListener("pointerover", pick);
      root.removeEventListener("focusin", pick);
    };
  }, [board]);

  return null;
}
