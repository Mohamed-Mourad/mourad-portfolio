"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./Masthead.module.css";

const NAV = [
  { label: "Labs", href: "https://labs.mourad.com", external: true },
  { label: "Studio", href: "https://studio.mourad.com", external: true },
  { label: "Robotics", href: "https://robotics.mourad.com", external: true },
  { label: "About", href: "/about", external: false },
] as const;

/** The sentence nav, with the current page marked. */
export function MastNav() {
  const path = usePathname();
  return (
    <nav className={styles.nav} aria-label="Primary">
      {NAV.map((item, i) => (
        <span key={item.label} className={styles.navItem}>
          {item.external ? (
            <a href={item.href} translate="no">
              {item.label}
            </a>
          ) : (
            <Link href={item.href} aria-current={path === item.href ? "page" : undefined}>
              {item.label}
            </Link>
          )}
          {i < NAV.length - 1 ? (
            <span className={styles.comma} aria-hidden="true">
              ,
            </span>
          ) : null}
        </span>
      ))}
    </nav>
  );
}
