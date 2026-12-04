import type { CSSProperties } from "react";
import Link from "next/link";
import { Pill } from "@mourad/ui/Pill";
import { WORDMARK_MASK, WORDMARK_STEMS } from "@mourad/ui/wordmark";
import { ARMS } from "./arms";
import { ArmCard } from "./ArmCard";
import { CairoClock } from "./CairoClock";
import { CLOCK_BOOT } from "./clock-boot";
import styles from "./Hero.module.css";
import { HeroIslands } from "./HeroIslands";
import { MotionControl } from "./MotionControl";
import { WORKS_BOOT } from "./works-boot";

const NAV = [
  { label: "Labs", href: "https://labs.mourad.com" },
  { label: "Studio", href: "https://studio.mourad.com" },
  { label: "About", href: "/about" },
] as const;

/**
 * The mourad.com hero: the name as a masthead of light, its dateline, the statement,
 * and the two arm cards. Server-rendered and complete without JavaScript.
 * Spec: docs/design/mourad-com/01-design-spec.md.
 */
export function Hero() {
  return (
    <section
      id="hero"
      className={styles.hero}
      style={{ "--wm": WORDMARK_MASK, "--stems": WORDMARK_STEMS } as CSSProperties}
      aria-labelledby="hero-headline"
    >
      <div className={styles.stage} aria-hidden="true">
        <HeroIslands />
      </div>

      <div className={styles.wrap}>
        <div className={styles.top}>
          <span className={styles.shafts} aria-hidden="true" />

          <header className={styles.mast} data-fade>
            <a className={styles.wordmark} href="/" aria-label="Mourad, home" aria-current="page" data-wordmark>
              <span className={styles.glyphs} aria-hidden="true" />
            </a>

            <div className={styles.dateline}>
              <nav className={styles.nav} aria-label="Primary">
                {NAV.map((item, index) => (
                  <span key={item.label} className={styles.navItem}>
                    {item.href.startsWith("/") ? (
                      <Link href={item.href} translate="no">
                        {item.label}
                      </Link>
                    ) : (
                      <a href={item.href} translate="no">
                        {item.label}
                      </a>
                    )}
                    {index < NAV.length - 1 ? (
                      <span className={styles.comma} aria-hidden="true">
                        ,
                      </span>
                    ) : null}
                  </span>
                ))}
              </nav>
              <div className={styles.meta}>
                <CairoClock />
                <script dangerouslySetInnerHTML={{ __html: CLOCK_BOOT }} />
                <Pill href="/contact" as={Link}>Contact</Pill>
              </div>
            </div>
          </header>

          <div className={styles.statement} data-statement data-fade>
            {/* The headline: chosen by the founder, 4 Dec 2026, when Robotics became part of Labs */}
            <h1 id="hero-headline" className={styles.headline}>
              <span className={styles.line} style={{ "--delay": "80ms", "--from-y": "12px" } as CSSProperties}>
                Software for clients.
              </span>{" "}
              <span className={styles.line} style={{ "--delay": "160ms", "--from-y": "10px" } as CSSProperties}>
                Experiments in the <em>open</em>.
              </span>
            </h1>
            <div className={styles.aside}>
              {/* PLACEHOLDER: subline copy, built only from confirmed facts in PRODUCT.md */}
              <p className={styles.subline} data-placeholder="Subline">
                <span className={styles.sentence}>Labs and Studio.</span> <span className={styles.sentence}>One senior team in Cairo.</span>
              </p>
              {/* The subline's last line: before the cards, so it is reached before the moving
                  content (WCAG 2.2.2; 06, changed after founder review). */}
              <MotionControl />
            </div>
          </div>
        </div>

        {/* The boot script below may mark the list data-works="build" before hydration: let it stand. */}
        <ul id="arms" className={styles.cards} role="list" aria-label="The two arms" data-fade tabIndex={-1} suppressHydrationWarning>
          {ARMS.map((arm, index) => (
            <ArmCard key={arm.id} arm={arm} index={index} />
          ))}
        </ul>
        <script dangerouslySetInnerHTML={{ __html: WORKS_BOOT }} />
      </div>

      <div className={styles.curtain} data-curtain aria-hidden="true" />
    </section>
  );
}
