import type { CSSProperties } from "react";
import { latest } from "@mourad/content";
import site from "../_site/site.module.css";
import styles from "./sections.module.css";

const HOST = { labs: "labs.mourad.com", studio: "studio.mourad.com", robotics: "robotics.mourad.com" } as const;
const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/**
 * Latest from all three: the three newest dated items across the arm sites, read at build time.
 * Renders nothing until there are at least three real items (today there are none; the build
 * logs why). Spec: docs/design/mourad-com/10-home-below-the-cards.md, section 3.
 */
export function Latest() {
  const items = latest();
  if (!items) return null;
  return (
    <section className={site.section} aria-labelledby="latest-heading">
      <h2 id="latest-heading" className={site.h2}>
        Latest from all three
      </h2>
      <ul className={styles.latest} role="list">
        {items.map((item) => (
          <li key={item.href} data-reveal-item>
            <a className={styles.latestItem} href={item.href}>
              <time className={styles.latestDate} dateTime={item.date}>
                {date.format(new Date(`${item.date}T00:00:00Z`))}
              </time>
              <span className={styles.latestTitle}>{item.title}</span>
              <span className={styles.latestSummary}>{item.summary}</span>
              <span className={styles.latestHost} style={{ "--accent": `var(--${item.arm})` } as CSSProperties}>
                <span className={styles.dot} aria-hidden="true" />
                <span translate="no">{HOST[item.arm]}</span> <span aria-hidden="true">↗</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
