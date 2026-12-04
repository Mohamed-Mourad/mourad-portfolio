import type { CSSProperties, ReactNode } from "react";
import { WORDMARK_STEMS } from "@mourad/ui/wordmark";
import site from "./site.module.css";
import styles from "./section.module.css";

type SectionProps = {
  id: string;
  /** The section's number, "01". */
  n: string;
  /** The title, with at most one italic word (<em>). */
  title: ReactNode;
  /** One line under the title. */
  line?: ReactNode;
  /** Bottom-aligned at the header's right: the section's controls, if it has any. */
  aside?: ReactNode;
  /** Mark the line as placeholder copy. */
  linePlaceholder?: string;
  children: ReactNode;
};

/**
 * A home-page section below the cards (16-home-v2.md, section 1): the band of light falling from
 * the name's stems onto the section's title, the header, then the content on the 12-column grid.
 * Server-rendered; nothing in the band moves.
 */
export function Section({ id, n, title, line, aside, linePlaceholder, children }: SectionProps) {
  return (
    <section id={id} className={styles.section} aria-labelledby={`${id}-title`} style={{ "--stems": WORDMARK_STEMS } as CSSProperties}>
      <div className={site.wrap}>
        <div className={styles.inner}>
          <span className={styles.band} aria-hidden="true" />
          <header className={styles.header}>
            <div className={styles.titles}>
              <p className={styles.n} aria-hidden="true">
                {n}
              </p>
              <h2 id={`${id}-title`} className={styles.title}>
                {title}
              </h2>
              {line ? (
                <p className={styles.line} data-placeholder={linePlaceholder}>
                  {line}
                </p>
              ) : null}
            </div>
            {aside ? <div className={styles.aside}>{aside}</div> : null}
          </header>
          {children}
        </div>
      </div>
    </section>
  );
}
