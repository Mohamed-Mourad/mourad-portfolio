import site from "../_site/site.module.css";
import styles from "./sections.module.css";

/**
 * The statement: one paragraph, a Geist claim running into an Instrument Serif explanation.
 * Spec: docs/design/mourad-com/10-home-below-the-cards.md, section 1.
 */
export function Statement() {
  return (
    <section className={site.section} aria-labelledby="statement-heading">
      <h2 id="statement-heading" className="sr-only">
        What Mourad is
      </h2>
      {/* PLACEHOLDER: the statement's words wait for the founder's approval. Built only from PRODUCT.md's facts. */}
      <p className={styles.statement} data-placeholder="Statement paragraph" data-reveal-item>
        <strong>Mourad is one senior team in Cairo, with three arms.</strong> Labs explores in the open: software, design and hardware. What it learns feeds Studio,
        which builds for clients, and Robotics, our concept work on machines that finish building interiors. Studio&rsquo;s client work pays for Labs, so the
        exploring keeps going.
      </p>
    </section>
  );
}
