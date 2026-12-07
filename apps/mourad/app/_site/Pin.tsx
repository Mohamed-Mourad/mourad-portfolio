import type { CSSProperties, ReactNode } from "react";
import styles from "./pin.module.css";

/**
 * A scroll pin's markup (22-scroll-pins.md, section 1): the track, the sticky box with the content,
 * and one snap marker per state. pin-scroll.ts turns it on. Rendered on the server, inert without script.
 */
export function PinTrack({
  count,
  align = "center",
  media,
  className,
  children,
}: {
  count: number;
  align?: "center" | "start";
  /** Pin only where this media query matches (How we work: the whole section on wider screens, the steps on phones). */
  media?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={styles.track}
      data-pin-track
      data-align={align}
      data-pin-media={media}
      style={{ "--n": count } as CSSProperties}
    >
      <div className={styles.sticky}>
        <div className={className}>{children}</div>
      </div>
      {Array.from({ length: count }, (_, k) => (
        <span key={k} className={styles.marker} style={{ "--k": k } as CSSProperties} aria-hidden="true" />
      ))}
    </div>
  );
}
