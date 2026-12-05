import type { CSSProperties } from "react";
import { ViewTransition } from "react";
import Link from "next/link";
import { Button } from "@mourad/ui/Button";
import { WORDMARK_MASK } from "@mourad/ui/wordmark";
import { CairoClock } from "../_hero/CairoClock";
import { clockBoot } from "../_hero/clock-boot";
import { MastNav } from "./MastNav";
import { CurrentLink } from "./CurrentLink";
import styles from "./Masthead.module.css";

/**
 * The compact masthead for every page but the home page: the name at reduced size in its bars of
 * light (the CSS still), the sentence nav, the Cairo clock and the Contact button, over one
 * hairline. Named for view transitions, so it holds while the page under it cross-fades.
 * Spec: docs/design/mourad-com/11-footer-and-site-layout.md.
 */
export function Masthead() {
  return (
    <ViewTransition name="masthead">
      <header className={styles.mast} style={{ "--wm": WORDMARK_MASK } as CSSProperties}>
        <Link className={styles.wordmark} href="/" aria-label="Mourad, home">
          <span className={styles.glyphs} aria-hidden="true" />
        </Link>
        <MastNav />
        <div className={styles.meta}>
          <CairoClock id="cairo-time-mast" />
          <script dangerouslySetInnerHTML={{ __html: clockBoot("cairo-time-mast") }} />
          <Button href="/contact" as={CurrentLink} kind="secondary" size="compact">
            Contact
          </Button>
        </div>
      </header>
    </ViewTransition>
  );
}
