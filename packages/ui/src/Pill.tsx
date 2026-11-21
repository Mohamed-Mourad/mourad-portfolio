import type { ReactNode } from "react";
import styles from "./Pill.module.css";

type PillProps = {
  href: string;
  children: ReactNode;
};

/** Secondary CTA from the CTA system: a ghost pill with a 1px border. */
export function Pill({ href, children }: PillProps) {
  return (
    <a className={styles.pill} href={href}>
      <span className={styles.label}>{children}</span>
    </a>
  );
}
