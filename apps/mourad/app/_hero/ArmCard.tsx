import type { CSSProperties } from "react";
import type { Arm } from "./arms";
import styles from "./Hero.module.css";

const DELAYS = ["380ms", "440ms"];

/**
 * One arm card: a type-only door. The whole card is a single link: the arm's name and one line
 * on what it does. This is the one place on the home page that says what each arm is.
 * Spec: docs/design/mourad-com/04-hero-revision.md, section A (the works were removed, 5 Dec 2026).
 */
export function ArmCard({ arm, index }: { arm: Arm; index: number }) {
  return (
    <li className={styles.item} style={{ "--delay": DELAYS[index], "--i": index } as CSSProperties}>
      <a
        className={styles.card}
        href={arm.href}
        data-arm={arm.id}
        style={{ "--accent": `var(--${arm.id})` } as CSSProperties}
      >
        {/* The name is read once, whole, with its verb; the visible name is hidden from assistive tech. */}
        <span className={styles.name} data-text="name">
          <span className={styles.srOnly}>
            Enter <span translate="no">{arm.name}</span>,{" "}
          </span>
          <span aria-hidden="true" translate="no">
            {arm.name}
          </span>
        </span>
        <span className={styles.arrow} aria-hidden="true">
          ↗
        </span>
        {/* PLACEHOLDER: one line on what the arm does. Built only from CLAUDE.md and PRODUCT.md. */}
        <span className={styles.about} data-text="line" data-placeholder={`${arm.name} card line`}>
          {arm.line}
        </span>
      </a>
    </li>
  );
}
