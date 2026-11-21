import styles from "../Hero.module.css";

const STEPS = ["#1d1d20", "#26262a", "#303035", "#3b3b41", "#47474e"];

/** PLACEHOLDER for the latest Studio case-study still: an empty, cropped frame. No fake client work. */
export function StudioVisual() {
  return (
    <svg className={styles.visual} viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect x="38" y="30" width="124" height="78" fill="none" stroke="#3b3b41" strokeWidth="1" />
      {STEPS.map((fill, i) => (
        <rect key={fill} x={38 + i * 24.8} y="88" width="24.8" height="20" fill={fill} />
      ))}
      <path
        d="M30 30H36M38 22V28M164 30H170M162 22V28M30 108H36M38 110V116M164 108H170M162 110V116"
        stroke="#8f8e88"
        strokeWidth="1"
      />
      <path d="M38 88 78 56 104 76 128 48 162 82" fill="none" stroke="#47474e" strokeWidth="1" />
    </svg>
  );
}
