import { CairoClock } from "../_hero/CairoClock";
import { clockBoot } from "../_hero/clock-boot";
import section from "../_site/section.module.css";
import site from "../_site/site.module.css";
import styles from "./founder.module.css";

/**
 * Section 03, a line from the founder (16-home-v2.md, section 4.3): one sentence of vision at
 * display size, signed. No quote marks, no box, no portrait, and no band of light (5 Dec 2026).
 */
export function FounderLine() {
  return (
    <section
      id="founder"
      className={`${section.section} ${styles.founder}`}
      aria-labelledby="founder-title"
    >
      <div className={site.wrap}>
        <div className={section.inner}>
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
