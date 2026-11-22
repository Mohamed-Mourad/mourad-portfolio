import { Fragment, type CSSProperties } from "react";
import type { Arm } from "./arms";
import styles from "./Hero.module.css";

const DELAYS = ["380ms", "440ms", "480ms"];
/** The stills are wider than any card, so one image serves every width, cropped by the slot. */
const STILL_W = 1024;
const STILL_H = 240;

/**
 * One arm card: a type-led door. The whole card is a single link. It leads with the arm's
 * name, says what the arm does, says where the link goes, and at its foot lives the arm's
 * creature. It shows nothing it does not have.
 * Spec: docs/design/morad-com/04-hero-revision.md, section A, and 05-creatures-in-cards.md.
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
        {/* The arm's creature (05-creatures-in-cards.md). First paint is a still of it at rest,
            generated from the creature itself (scripts/creature-stills.mjs); CreatureSlots puts
            the live one in its place, in the same pose, when the card is approached. */}
        <span className={styles.slot} data-creature-slot={arm.id} aria-hidden="true">
          <picture className={styles.still}>
            <source type="image/avif" srcSet={`/creatures/${arm.id}.avif 1x, /creatures/${arm.id}@2x.avif 2x`} />
            <source type="image/webp" srcSet={`/creatures/${arm.id}.webp 1x, /creatures/${arm.id}@2x.webp 2x`} />
            {/* A plain img on purpose: the still must reach the page pixel for pixel, unresampled. */}
            <img
              src={`/creatures/${arm.id}.webp`}
              alt=""
              width={STILL_W}
              height={STILL_H}
              // On phones the first card's still is in the first screen and is the largest thing
              // painted: it loads at once so LCP does not wait on it. The others are below the fold.
              loading={index === 0 ? "eager" : "lazy"}
              fetchPriority={index === 0 ? "high" : "low"}
              decoding={index === 0 ? "sync" : "async"}
              draggable={false}
            />
          </picture>
        </span>
      </a>
    </li>
  );
}
