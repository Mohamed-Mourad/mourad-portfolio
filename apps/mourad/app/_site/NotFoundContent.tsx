import type { CSSProperties } from "react";
import Link from "next/link";
import { WORDMARK_MASK } from "@mourad/ui/wordmark";
import cta from "./cta.module.css";
import styles from "../not-found.module.css";

/** The 404's content: the name in its light, one line, the three arms, the way home (14-other-pages.md). */
export function NotFoundContent() {
  return (
    <div className={styles.page} style={{ "--wm": WORDMARK_MASK } as CSSProperties}>
      <Link className={styles.wordmark} href="/" aria-label="Mourad, home">
        <span className={styles.glyphs} aria-hidden="true" />
      </Link>
      <h1 className={styles.line}>This page isn&rsquo;t built yet.</h1>
      <p className={styles.arms}>
        <a href="https://labs.mourad.com" translate="no">
          Labs <span aria-hidden="true">↗</span>
        </a>
        <span aria-hidden="true">, </span>
        <a href="https://studio.mourad.com" translate="no">
          Studio <span aria-hidden="true">↗</span>
        </a>
        <span aria-hidden="true">, </span>
        <a href="https://robotics.mourad.com" translate="no">
          Robotics <span aria-hidden="true">↗</span>
        </a>
      </p>
      <div className={cta.row}>
        <Link className={cta.primary} href="/">
          Back to home
        </Link>
      </div>
    </div>
  );
}
