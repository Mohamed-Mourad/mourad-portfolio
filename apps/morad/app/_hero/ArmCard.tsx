import { Fragment, type CSSProperties } from "react";
import type { Arm } from "./arms";
import styles from "./Hero.module.css";

const DELAYS = ["380ms", "440ms", "480ms"];
/** The stills are wider and taller than any card, anchored to its foot: one image serves every card (06). */
const STILL_W = 1024;
const STILL_H = 512;

/**
 * One arm card: a type-led door. The whole card is a single link. It leads with the arm's
 * name, says what the arm does and where the link goes, printed over the arm's small world,
 * whose creature lives in the card's foot. It shows nothing it does not have.
 * Spec: docs/design/morad-com/04-hero-revision.md, section A, 05-creatures-in-cards.md and
 * 06-creature-worlds.md.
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
        {/* The name's letters are their own boxes, so the creature can nudge or light one (06,
            section 3). They are hidden from assistive tech; the name is read once, whole. */}
        <span className={styles.name} data-text="name">
          <span className={styles.srOnly}>
            Enter <span translate="no">{arm.name}</span>,{" "}
          </span>
          <span aria-hidden="true" translate="no">
            {[...arm.name].map((ch, i) => (
              <span key={i} className={styles.letter} data-letter>
                {ch}
              </span>
            ))}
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
        {/* The band the creature's camera is framed in: the card's foot, 240 px (06, section 1). */}
        <span className={styles.slot} data-creature-slot={arm.id} aria-hidden="true" />
        {/* The arm's world fills the card under the text. First paint is a still of it, generated
            from the creature itself (scripts/creature-stills.mjs); CreatureSlots puts the live
            one in its place, in the same state, when the card is about to be seen. */}
        <span className={styles.world} data-creature-world={arm.id} aria-hidden="true">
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
