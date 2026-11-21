import styles from "../Hero.module.css";

/** PLACEHOLDER concept: a raw concrete room with a wireframe of the finished interior over it. */
export function RoboticsVisual() {
  return (
    <svg className={styles.visual} viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {/* the raw room, one-point perspective */}
      <path d="M0 0H200L138 44H62Z" fill="#2b2b2e" />
      <path d="M0 0 62 44V104L0 150Z" fill="#232326" />
      <path d="M200 0 138 44V104L200 150Z" fill="#1f1f22" />
      <path d="M62 44H138V104H62Z" fill="#303034" />
      <path d="M0 150 62 104H138L200 150Z" fill="#19191b" />
      {/* the finished interior, as a wireframe */}
      <g fill="none" stroke="var(--robotics)" strokeWidth="0.9">
        <path d="M62 44H138V104H62Z" />
        <path d="M0 0 62 44M200 0 138 44M0 150 62 104M200 150 138 104" />
        <path d="M31 22H169M100 0V44M15.5 11H184.5M46.5 33H153.5M50 0 81 44M150 0 119 44" />
        <path d="M84 104V70H116V104M200 128 169 104.5V66L200 52" />
      </g>
    </svg>
  );
}
