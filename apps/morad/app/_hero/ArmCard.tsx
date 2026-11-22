import type { CSSProperties, ReactNode } from "react";
import type { Arm, ArmId } from "./arms";
import styles from "./Hero.module.css";
import { LabsVisual } from "./visuals/LabsVisual";
import { RoboticsVisual } from "./visuals/RoboticsVisual";
import { StudioVisual } from "./visuals/StudioVisual";

const VISUALS: Record<ArmId, { node: ReactNode; tag: string }> = {
  labs: { node: <LabsVisual />, tag: "Sample" },
  studio: { node: <StudioVisual />, tag: "Sample" },
  robotics: { node: <RoboticsVisual />, tag: "Concept" },
};

const DELAYS = ["380ms", "440ms", "480ms"];

/** One arm card. The whole card is a single link; every state is CSS. */
export function ArmCard({ arm, index }: { arm: Arm; index: number }) {
  const visual = VISUALS[arm.id];
  return (
    <li className={styles.item} style={{ "--delay": DELAYS[index] } as CSSProperties}>
      <a
        className={styles.card}
        href={arm.href}
        data-arm={arm.id}
        aria-label={`Enter ${arm.name}, ${arm.host}`}
        style={{ "--accent": `var(--${arm.id})` } as CSSProperties}
      >
        <span className={styles.head}>
          <span className={styles.name}>
            <span className={styles.cardDot} aria-hidden="true" />
            <span translate="no">{arm.name}</span>
          </span>
          <span className={styles.action}>
            <span className={styles.swap}>
              <span className={styles.enter}>Enter {arm.name}</span>
              <span className={styles.host} translate="no">
                {arm.host}
              </span>
            </span>
            <span className={styles.arrow} aria-hidden="true">
              ↗
            </span>
          </span>
        </span>
        <span className={styles.shell} data-shell>
          <span className={styles.fill} aria-hidden="true" />
          {/* PLACEHOLDER: no real visual exists for this arm yet (PRODUCT.md, Evidence on Hand) */}
          <span className={styles.panel}>
            {visual.node}
            <span className={styles.tag}>{visual.tag}</span>
          </span>
        </span>
      </a>
    </li>
  );
}
