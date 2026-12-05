"use client";

import { useEffect, useState } from "react";
import styles from "./work.module.css";

/**
 * "On this page" (20-work-page.md, 1.4): the article's sections on the commission rail, turned to
 * run down the left. The section whose heading last passed 30% of the viewport is lit in the arm's
 * color and marked aria-current. Server-rendered complete (no section lit) without JavaScript.
 */
export function Contents({ sections }: { sections: { id: string; title: string }[] }) {
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const line = window.innerHeight * 0.3;
      let on: string | null = null;
      for (const s of sections) {
        const h = document.getElementById(s.id);
        if (h && h.getBoundingClientRect().top <= line) on = s.id;
      }
      setCurrent(on ?? sections[0]?.id ?? null);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    frame = requestAnimationFrame(read);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [sections]);

  return (
    <nav className={styles.contents} aria-label="On this page">
      <p className={styles.contentsLabel}>On this page</p>
      <ol className={styles.contentsList} role="list">
        {sections.map((s) => (
          <li key={s.id} data-on={current === s.id ? "" : undefined}>
            <a
              href={`#${s.id}`}
              aria-current={current === s.id ? "location" : undefined}
              onClick={(e) => {
                // Focus the heading too, so keyboard and screen-reader users land where they are taken.
                const h = document.getElementById(s.id);
                if (!h) return;
                e.preventDefault();
                h.scrollIntoView({
                  block: "start",
                  behavior:
                    document.documentElement.dataset.pageMotion === "playing" ? "smooth" : "auto",
                });
                h.focus({ preventScroll: true });
                history.replaceState(null, "", `#${s.id}`);
              }}
            >
              {s.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
