import { Fragment, type CSSProperties } from "react";
import type { Arm } from "./arms";
import styles from "./Hero.module.css";

const DELAYS = ["380ms", "440ms", "480ms"];

/**
 * One arm card: a type-led door. The whole card is a single link. It leads with the arm's
 * name, says what the arm does and where the link goes. Its foot is the band where the arm's
 * work will be drawn ("the works", docs/design/morad-com/09-the-works.md); until then the band
 * shows the card's surface only. It shows nothing it does not have.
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
        {/* The name is read once, whole, with its verb; the visible name is hidden from assistive tech. */}
        <span className={styles.name} data-text="name">
          <span className={styles.srOnly}>
            Enter <span translate="no">{arm.name}</span>,{" "}
          </span>
          <span aria-hidden="true" translate="no">
            {arm.name}
          </span>
        </span>
        {/* PLACEHOLDER: one line on what the arm does. Built only from CLAUDE.md and PRODUCT.md. */}
        <span className={styles.about} data-text="line" data-placeholder={`${arm.name} card line`}>
          {arm.line}
        </span>
        <span className={styles.cardMeta} data-text="host">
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
        {/* The works band: the card's foot, where the arm's work will be drawn. Empty for now. */}
        <span className={styles.band} data-works-band={arm.id} aria-hidden="true" />
      </a>
    </li>
  );
}
