import type { CSSProperties } from "react";
import { WORDMARK_STEMS } from "@mourad/ui/wordmark";
import { CairoClock } from "../_hero/CairoClock";
import { clockBoot } from "../_hero/clock-boot";
import section from "../_site/section.module.css";
import site from "../_site/site.module.css";
import styles from "./founder.module.css";

/**
 * Section 03, a line from the founder (16-home-v2.md, section 4.3): one sentence of vision at
 * display size, signed, with a taller band of light falling onto it, so the page's last words
 * before the footer are lit the way its first are. No quote marks, no box, no portrait.
 */
export function FounderLine() {
  return (
    <section
      id="founder"
      className={`${section.section} ${styles.founder}`}
      aria-labelledby="founder-title"
      style={{ "--stems": WORDMARK_STEMS } as CSSProperties}
    >
      <div className={site.wrap}>
        <div className={section.inner}>
          <span className={section.band} aria-hidden="true" />
          <p className={section.n} aria-hidden="true">
            03
          </p>
          <h2 id="founder-title" className="sr-only">
            A note from the founder
          </h2>
          <figure className={styles.figure} data-reveal-item>
            <blockquote className={styles.quote}>
              {/* PLACEHOLDER: the founder writes or picks the line (16-home-v2.md, section 4.3, three drafts). */}
              <p className={styles.line} data-placeholder="Founder line">
                We build the tools, the products and, one day, the <em>machines</em>.
              </p>
            </blockquote>
            <figcaption className={styles.signature}>
              <span className={styles.name} translate="no">
                Mohamed Mourad
              </span>
              <span className={styles.role}>Founder</span>
              <CairoClock id="cairo-time-founder" />
              <script dangerouslySetInnerHTML={{ __html: clockBoot("cairo-time-founder") }} />
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
