import type { ReactNode } from "react";
import { PinTrack } from "./Pin";
import site from "./site.module.css";
import styles from "./section.module.css";

type SectionProps = {
  id: string;
  /** The title, with at most one italic word (<em>). */
  title: ReactNode;
  /** One line under the title. */
  line?: ReactNode;
  /** Bottom-aligned at the header's right: the section's controls, if it has any. */
  aside?: ReactNode;
  /** Mark the line as placeholder copy. */
  linePlaceholder?: string;
  /** Pin the header and content while the page scrolls through this many states (22-scroll-pins.md). */
  pin?: { count: number; align?: "center" | "start"; media?: string };
  children: ReactNode;
};

/**
 * A home-page section below the cards (16-home-v2.md, section 1): the header, then the content on
 * the 12-column grid. The name's light ends above the cards; no section relights it (5 Dec 2026).
 */
export function Section({ id, title, line, aside, linePlaceholder, pin, children }: SectionProps) {
  const inner = (
    <>
      <header className={styles.header}>
        <div className={styles.titles}>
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
    </>
  );
  return (
    <section id={id} className={styles.section} aria-labelledby={`${id}-title`}>
      <div className={site.wrap}>
        {pin ? (
          <PinTrack count={pin.count} align={pin.align} media={pin.media} className={styles.inner}>
            {inner}
          </PinTrack>
        ) : (
          <div className={styles.inner}>{inner}</div>
        )}
      </div>
    </section>
  );
}
