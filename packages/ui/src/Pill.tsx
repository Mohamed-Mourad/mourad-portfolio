import type { ComponentType, ReactNode } from "react";
import styles from "./Pill.module.css";

type LinkLike = ComponentType<{ href: string; className?: string; children?: ReactNode }>;

type PillProps = {
  href: string;
  children: ReactNode;
  /** The link component to render (e.g. next/link, for client navigation). Defaults to a plain <a>. */
  as?: LinkLike;
};

/** Secondary CTA from the CTA system: a ghost pill with a 1px border. */
export function Pill({ href, children, as: Link }: PillProps) {
  const label = <span className={styles.label}>{children}</span>;
  if (Link)
    return (
      <Link className={styles.pill} href={href}>
        {label}
      </Link>
    );
  return (
    <a className={styles.pill} href={href}>
      {label}
    </a>
  );
}
