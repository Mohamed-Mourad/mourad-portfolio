import type { CSSProperties } from "react";
import styles from "./PlaceholderPlate.module.css";

type PlaceholderPlateProps = {
  /** What the real image must be, in one line: shown in the plate's corner. */
  brief: string;
  /** The slot's aspect ratio as a CSS value ("4 / 3"). Omit to fill the parent's height. */
  ratio?: string;
  className?: string;
};

/**
 * Stands in for an image that does not exist yet, in preview builds only (16-home-v2.md, section 2).
 * The site's own material, never fake UI: a Shell Black plate holding the bars of light at low
 * intensity, and a one-line brief of what the real image must be. A parent can "develop" it on
 * attention by raising the light through [data-plate-light].
 */
export function PlaceholderPlate({ brief, ratio, className }: PlaceholderPlateProps) {
  return (
    <span
      className={className ? `${styles.plate} ${className}` : styles.plate}
      style={ratio ? ({ "--ratio": ratio } as CSSProperties) : undefined}
      data-placeholder="Image"
    >
      <span className={styles.light} data-plate-light aria-hidden="true" />
      <span className={styles.brief} data-plate-brief>
        {brief}
      </span>
    </span>
  );
}
