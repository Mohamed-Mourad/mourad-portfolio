import type { CSSProperties } from "react";
import { Pill } from "@mourad/ui/Pill";
import { WORDMARK_MASK, WORDMARK_STEMS } from "@mourad/ui/wordmark";
import { hasRoles } from "@mourad/content";
import { CITY, CONTACT_EMAIL } from "./contact";
import { CurrentLink } from "./CurrentLink";
import site from "./site.module.css";
import styles from "./Footer.module.css";

const ARMS = [
  { label: "Labs", href: "https://labs.mourad.com" },
  { label: "Studio", href: "https://studio.mourad.com" },
  { label: "Robotics", href: "https://robotics.mourad.com" },
] as const;

/**
 * The footer on every page: get in touch, the arm switcher, and the name edge to edge in its
 * bars of light, its stems' columns rising into the footer, so the page closes on the name.
 * Server-rendered CSS; nothing moves. Spec: docs/design/mourad-com/11-footer-and-site-layout.md.
 */
export function Footer() {
  const careers = hasRoles();
  return (
    <footer className={styles.footer} style={{ "--wm": WORDMARK_MASK, "--stems": WORDMARK_STEMS } as CSSProperties}>
      <h2 className="sr-only">Mourad</h2>
      <span className={styles.shafts} aria-hidden="true" />
      <div className={site.wrap}>
        <div id="footer-contact" className={styles.contact} tabIndex={-1}>
          <Pill href="/contact" as={CurrentLink}>Get in touch</Pill>
          {/* PLACEHOLDER: the public contact email is not decided */}
          <a className={styles.email} href={`mailto:${CONTACT_EMAIL}`} data-placeholder="Contact email">
            {CONTACT_EMAIL}
          </a>
        </div>
        <div className={styles.row}>
          <p className={styles.city} translate="no">
            {CITY}
          </p>
          <nav className={styles.switcher} aria-label="Mourad and its arms">
            <ul role="list">
              <li>
                <CurrentLink href="/" translate="no">
                  Mourad <span aria-hidden="true">→</span>
                </CurrentLink>
              </li>
              {ARMS.map((a) => (
                <li key={a.label}>
                  <a href={a.href} translate="no">
                    {a.label} <span aria-hidden="true">↗</span>
                  </a>
                </li>
              ))}
              {careers ? (
                <li>
                  <CurrentLink href="/careers">
                    Careers <span aria-hidden="true">→</span>
                  </CurrentLink>
                </li>
              ) : null}
              <li>
                <CurrentLink href="/privacy">
                  Privacy <span aria-hidden="true">→</span>
                </CurrentLink>
              </li>
            </ul>
          </nav>
        </div>
      </div>
      <div className={styles.mark} aria-hidden="true">
        <span className={styles.glyphs} />
      </div>
    </footer>
  );
}
