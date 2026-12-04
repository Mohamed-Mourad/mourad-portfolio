"use client";

import { useEffect, useState, type CSSProperties } from "react";
import styles from "./news.module.css";

type Filter = "all" | "labs" | "studio" | "robotics";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "labs", label: "Labs" },
  { id: "studio", label: "Studio" },
  { id: "robotics", label: "Robotics" },
];

/**
 * News's arm filter (16-home-v2.md, section 4.1). The board is server-rendered showing every arm;
 * this island hides the items of other arms and re-slots the rest in date order (first: feature,
 * next two: side, then rows), with a short crossfade while motion is playing. In preview builds it
 * also reads ?news=index to show the index layout.
 */
export function NewsFilter({ counts, board, variants }: { counts: Record<Filter, number>; board: string; variants: boolean }) {
  const [filter, setFilter] = useState<Filter>("all");

  useEffect(() => {
    if (!variants) return;
    const v = new URLSearchParams(window.location.search).get("news");
    if (v === "index" || v === "table") document.getElementById(board)?.setAttribute("data-variant", v);
  }, [board, variants]);

  function apply(next: Filter) {
    const root = document.getElementById(board);
    if (!root) return;
    let seen = 0;
    let first = -1;
    for (const el of root.querySelectorAll<HTMLElement>("[data-i][data-arm]")) {
      const out = next !== "all" && el.dataset.arm !== next;
      el.toggleAttribute("data-out", out);
      if (el.matches("[data-slot]") && !out) {
        el.dataset.slot = seen === 0 ? "feature" : seen < 3 ? "side" : "row";
        if (first < 0) first = Number(el.dataset.i);
        seen += 1;
      }
    }
    root.dataset.filter = next;
    root.dataset.current = String(Math.max(first, 0));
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
