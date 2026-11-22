import styles from "../Hero.module.css";

const COLS = 17;
const ROWS = 8;
// The letter L on the stroke grid: a stem and a foot.
const inLetter = (c: number, r: number) =>
  (c >= 6 && c <= 7 && r <= 6) || (r === 6 && c >= 6 && c <= 11);

/** PLACEHOLDER for a Labs playground letter: an "L" in a field of strokes that lean on hover. */
export function LabsVisual() {
  const strokes = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const on = inLetter(c, r);
      const x = 12 + c * 11;
      // The field starts below the tag in the panel's top-left corner.
      const y = 34 + r * 13;
      const half = on ? 5 : 2.5;
      strokes.push(
        <line
          key={`${c}-${r}`}
          className={on ? styles.strokeOn : styles.strokeOff}
          x1={x}
          y1={y - half}
          x2={x}
          y2={y + half}
        />,
      );
    }
  }
  return (
    <svg className={styles.visual} viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g className={styles.strokes}>{strokes}</g>
    </svg>
  );
}
