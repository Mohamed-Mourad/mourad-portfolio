import site from "../_site/site.module.css";
import styles from "./sections.module.css";

/**
 * A short first-person note from the founder, set as a letter. Shared by the home page and /about.
 * Spec: docs/design/mourad-com/10-home-below-the-cards.md, section 4.
 */
export function FounderNote({ id = "note-heading" }: { id?: string }) {
  return (
    <section className={site.section} aria-labelledby={id}>
      <h2 id={id} className="sr-only">
        A note from the founder
      </h2>
      <div className={styles.note} data-reveal-item>
        {/* PLACEHOLDER: the founder writes his own note; this draft holds its place and its length. */}
        <p className={styles.noteBody} data-placeholder="Founder note">
          I started Mourad so one senior team could do three kinds of work and let each sharpen the others. Labs is where we explore in the open. Studio is where
          we build for clients, and it pays for Labs. Robotics is where we take on a hard problem in construction: finishing interiors once the structure is up.
          It is early, so we show it as concept work until we have something measured. If any of this is close to what you are building, write to us.
        </p>
        <p className={styles.signature}>
          <span translate="no">Mohamed Mourad</span>
          <span className={styles.signatureRole}>Founder, Cairo</span>
        </p>
      </div>
    </section>
  );
}
