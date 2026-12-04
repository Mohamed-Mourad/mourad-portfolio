"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import styles from "./news.module.css";

type Filter = "all" | "labs" | "studio" | "robotics";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "labs", label: "Labs" },
  { id: "studio", label: "Studio" },
  { id: "robotics", label: "Robotics" },
];

/**
 * News's controls (16-home-v2.md, section 4.1). The board is server-rendered with every arm and
 * the newest item previewed. This island:
 * - moves the preview (data-on on the row, its bento and its ruler stem) to the row being pointed
 *   at or focused, and keeps it there until another row is chosen, so the preview never flickers
 *   back as the pointer crosses the gaps;
 * - filters by arm: hides the other arms' rows and previews the newest one left, with a short
 *   crossfade while motion is playing.
 */
export function NewsControls({ counts, board }: { counts: Record<Filter, number>; board: string }) {
  const [filter, setFilter] = useState<Filter>("all");
  const active = useRef(0);

  function show(i: number) {
    const root = document.getElementById(board);
    if (!root || i === active.current) return;
    active.current = i;
    for (const el of root.querySelectorAll<HTMLElement>("[data-i]")) el.toggleAttribute("data-on", Number(el.dataset.i) === i);
  }

  useEffect(() => {
    const root = document.getElementById(board);
    if (!root) return;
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
    // show reads only refs and the board id
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board]);

  function apply(next: Filter) {
    const root = document.getElementById(board);
    if (!root) return;
    let first = -1;
    for (const row of root.querySelectorAll<HTMLElement>("li[data-i]")) {
      const out = next !== "all" && row.dataset.arm !== next;
      row.toggleAttribute("data-out", out);
      if (!out && first < 0) first = Number(row.dataset.i);
    }
    root.dataset.filter = next;
    active.current = -1;
    show(Math.max(first, 0));
  }

  function choose(next: Filter) {
    if (next === filter) return;
    setFilter(next);
    const root = document.getElementById(board);
    const moving = document.documentElement.getAttribute("data-page-motion") === "playing";
    if (!root || !moving) return apply(next);
    root.setAttribute("data-fading", "");
    window.setTimeout(() => {
      apply(next);
      requestAnimationFrame(() => root.removeAttribute("data-fading"));
    }, 140);
  }

  return (
    <div className={styles.filter} role="group" aria-label="Show news from">
      {FILTERS.map((f) =>
        counts[f.id] > 0 || f.id === "all" ? (
          <button
            key={f.id}
            type="button"
            className={styles.filterButton}
            aria-pressed={filter === f.id}
            aria-controls={board}
            onClick={() => choose(f.id)}
            style={f.id === "all" ? undefined : ({ "--accent": `var(--${f.id})` } as CSSProperties)}
          >
            {f.id === "all" ? null : <span className={styles.dot} aria-hidden="true" />}
            {f.label}
            <sup className={styles.count} aria-hidden="true">
              {counts[f.id]}
            </sup>
            <span className="sr-only">, {counts[f.id]} items</span>
          </button>
        ) : null,
      )}
    </div>
  );
}
