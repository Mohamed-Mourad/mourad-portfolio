import { ContactForm } from "../../_contact/ContactForm";
import { CITY, CONTACT_EMAIL } from "../../_site/contact";
import { pageMeta } from "../../_site/meta";
import styles from "./page.module.css";

export const metadata = pageMeta({
  title: "Contact · Mourad",
  description: "Write to Mourad: work with Studio, talk about Labs, or partner on Robotics.",
  path: "/contact",
});

/** /contact: one form that routes to the right arm. Spec: docs/design/mourad-com/13-contact.md. */
export default function ContactPage() {
  // The Studio booking link: hidden until it is set (the founder plans a custom booking page).
  const booking = process.env.NEXT_PUBLIC_CALCOM_STUDIO || null;
  return (
    <section className={styles.page} aria-labelledby="contact-heading">
      <h1 id="contact-heading" className={styles.heading}>
        Get in touch
      </h1>
      <ContactForm email={CONTACT_EMAIL} booking={booking} />
      <p className={styles.direct}>
        {/* PLACEHOLDER: the public contact email is not decided */}
        Or write to{" "}
        <a href={`mailto:${CONTACT_EMAIL}`} data-placeholder="Contact email">
          {CONTACT_EMAIL}
        </a>
        . <span translate="no">{CITY}</span>.
      </p>
    </section>
  );
}
