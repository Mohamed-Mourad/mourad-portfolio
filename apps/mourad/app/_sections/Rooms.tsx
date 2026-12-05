import type { CSSProperties } from "react";
import styles from "./rooms.module.css";

/**
 * The key under the drawing names each room (Labs left, Studio right) and what it passes to the
 * other. It does not describe the arms again: the cards above do that (5 Dec 2026). PLACEHOLDER copy.
 */
const KEY = [
  { id: "labs", name: "Labs", passes: "Tools and prototypes → Studio" },
  { id: "studio", name: "Studio", passes: "Revenue → Labs" },
] as const;

const ALT =
  "A line drawing of two rooms in cutaway. On the left, Labs: a pegboard of tools, a 3D printer, a small robot arm smoothing a test panel, and a keyboard built into a game-controller shell on the bench. On the right, the larger Studio: a desk with two monitors, a round table with laptops and cups, an olive tree and a wall of cards. In the doorway between them, a small wheeled robot carries the controller keyboard from Labs to Studio. The chairs are pushed back; no one is in the rooms.";

/**
 * The cutaway of the two rooms (17-how-we-work-image.md, "As built"): the drawing at full measure,
 * a light passing across it once from Labs to Studio, and the key under it. On /about since
 * 5 Dec 2026 (founder): it was the first part of the home page's How we work. The drawing is traced
 * to SVG from the founder's image and has no people in it, so it claims no headcount.
 */
export function Rooms() {
  return (
    <div className={styles.rooms}>
      <figure className={styles.drawing} data-light-once data-reveal-item>
        {/* The traced drawing must not be resampled: it is an SVG and its line is the point. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className={styles.image}
          src="/how/cutaway.svg"
          width={1446}
          height={632}
          alt={ALT}
          loading="lazy"
          decoding="async"
        />
        <span className={styles.shade} aria-hidden="true" />
      </figure>

      <ul className={styles.key} role="list" aria-label="The two arms and what moves between them">
        {KEY.map((k) => (
          <li
            key={k.id}
            className={styles.keyRow}
            data-arm={k.id}
            data-placeholder={`Rooms key: ${k.name}`}
            style={{ "--accent": `var(--${k.id})` } as CSSProperties}
          >
            <span className={styles.keyName}>
              <span className={styles.dot} aria-hidden="true" />
              <span translate="no">{k.name}</span>
            </span>
            <span className={styles.keyPasses}>{k.passes}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
