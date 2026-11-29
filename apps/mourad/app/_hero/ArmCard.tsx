import { Fragment, type CSSProperties } from "react";
import type { Arm } from "./arms";
import styles from "./Hero.module.css";

const DELAYS = ["380ms", "440ms", "480ms"];

/** The works' stills: the key beat of each scene, rendered by scripts/works/stills.mjs (960 × 240). */
const STILL = (id: string, v: string, ext: string) => `/works/${id}-${v}.${ext}`;

/**
 * One arm card: a type-led door. The whole card is a single link. It leads with the arm's
 * name, says what the arm does and where the link goes. Its foot is the works band, where the
 * arm's work is drawn ("the works", docs/design/mourad-com/09-the-works.md): server-rendered as
 * the key beat's still, then played live by @mourad/works.
 * Spec: docs/design/mourad-com/04-hero-revision.md, section A.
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
          {arm.spoken ? (
            <>
              <span className={styles.srOnly}>{arm.spoken}</span>
              <span aria-hidden="true">{arm.line}</span>
            </>
          ) : (
            arm.line
          )}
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
        {/* The works band: the still first; the live scene (WorksMount) takes over when it can play. */}
        <span className={styles.band} data-works-band={arm.id} aria-hidden="true">
          <picture className={styles.still}>
            <source media="(max-width: 479.98px)" type="image/avif" srcSet={`${STILL(arm.id, "1x", "avif")} 1x, ${STILL(arm.id, "2x-n", "avif")} 2x`} />
            <source media="(max-width: 479.98px)" type="image/webp" srcSet={`${STILL(arm.id, "1x", "webp")} 1x, ${STILL(arm.id, "2x-n", "webp")} 2x`} />
            <source type="image/avif" srcSet={`${STILL(arm.id, "1x", "avif")} 1x, ${STILL(arm.id, "2x", "avif")} 2x`} />
            <img src={STILL(arm.id, "1x", "webp")} srcSet={`${STILL(arm.id, "1x", "webp")} 1x, ${STILL(arm.id, "2x", "webp")} 2x`} width={960} height={240} alt="" loading={index === 0 ? "eager" : "lazy"} decoding="async" />
          </picture>
          {arm.concept ? <span className={styles.concept}>Concept</span> : null}
        </span>
      </a>
    </li>
  );
}
