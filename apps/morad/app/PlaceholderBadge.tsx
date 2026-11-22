"use client";

import { useEffect, useState } from "react";
import styles from "./PlaceholderBadge.module.css";

/**
 * Development only. A small fixed badge that counts the elements marked `data-placeholder`
 * and lists them on hover or focus. It replaces outlines drawn on the page itself, which
 * made every screenshot look broken. Rendered by the layout only when NODE_ENV is development.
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
      setItems(found);
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  if (items.length === 0) return null;

  return (
    <aside className={styles.badge} aria-label="Placeholder copy on this page" tabIndex={0}>
      <span className={styles.count}>
        Placeholder copy · {items.length} {items.length === 1 ? "item" : "items"}
      </span>
      <ul className={styles.list}>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </aside>
  );
}
