"use client";

import { useEffect, useState } from "react";
import styles from "./PlaceholderBadge.module.css";

/**
 * Development only. A small fixed badge that counts the elements marked `data-placeholder`
 * and lists them when opened. It replaces outlines drawn on the page itself, which made
 * every screenshot look broken. The layout only loads this module when NODE_ENV is development.
 */
export function PlaceholderBadge() {
  const [items, setItems] = useState<string[]>([]);

  useEffect(() => {
    const read = () => {
      const found = Array.from(document.querySelectorAll<HTMLElement>("[data-placeholder]"), (el) => {
        const label = el.dataset.placeholder || el.tagName.toLowerCase();
        const text = (el.textContent ?? "").trim().replace(/\s+/g, " ");
        return `${label}: ${text.length > 60 ? `${text.slice(0, 57)}…` : text}`;
      });
      setItems((current) => (current.join("\n") === found.join("\n") ? current : found));
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  if (items.length === 0) return null;

  // A details element: it opens on hover, on click, on tap and from the keyboard.
  return (
    <details className={styles.badge}>
      <summary className={styles.count}>
        Placeholder copy · {items.length} {items.length === 1 ? "item" : "items"}
      </summary>
      <ul className={styles.list}>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </details>
  );
}
