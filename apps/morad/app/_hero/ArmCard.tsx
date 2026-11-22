import { Fragment, type CSSProperties } from "react";
import type { Arm } from "./arms";
import styles from "./Hero.module.css";

const DELAYS = ["380ms", "440ms", "480ms"];

/**
 * One arm card: a type-led door. The whole card is a single link. It leads with the arm's
 * name, says what the arm does, says where the link goes, and holds an empty slot for the
 * arm's creature. It shows nothing it does not have.
 * Spec: docs/design/morad-com/04-hero-revision.md, section A.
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
        <span className={styles.name}>
          <span className={styles.srOnly}>Enter </span>
          <span translate="no">{arm.name}</span>
          <span className={styles.srOnly}>, </span>
        </span>
        {/* PLACEHOLDER: one line on what the arm does. Built only from CLAUDE.md and PRODUCT.md. */}
        <span className={styles.about} data-placeholder={`${arm.name} card line`}>
          {arm.line}
        </span>
        <span className={styles.cardMeta}>
          <span className={styles.srOnly}>, </span>
          <span className={styles.cardDot} aria-hidden="true" />
          {/* If the subdomain has to wrap (large text sizes), it breaks before a dot. */}
          <span className={styles.host} translate="no">
            {arm.host.split(".").map((part, i) => (
              <Fragment key={i}>
                {i > 0 ? <wbr /> : null}
                {i > 0 ? "." : ""}
                {part}
              </Fragment>
            ))}
          </span>
          <span className={styles.arrow} aria-hidden="true">
            ↗
          </span>
        </span>
        {/* Reserved for the arm's animated creature. Until it exists it is empty: the light
            that falls from the name through this card (.card::before) is strongest here. */}
        <span className={styles.slot} data-creature-slot={arm.id} aria-hidden="true" />
      </a>
    </li>
  );
}
