import Link from "next/link";
import { Button } from "@mourad/ui/Button";
import { CONTACT_EMAIL } from "../../_site/contact";
import { pageMeta } from "../../_site/meta";
import cta from "../../_site/cta.module.css";
import styles from "./privacy.module.css";

export const metadata = pageMeta({
  title: "Privacy · Mourad",
  description: "What mourad.com collects, and how to ask about your data.",
  path: "/privacy",
});

/** /privacy. Placeholder legal copy, to be reviewed before launch. Spec: docs/design/mourad-com/14-other-pages.md. */
export default function PrivacyPage() {
  return (
    // PLACEHOLDER: legal copy, to be reviewed before launch
    <article className={styles.page} aria-labelledby="privacy-heading" data-placeholder="Privacy policy (legal review)">
      <h1 id="privacy-heading" className={styles.heading}>
        Privacy
      </h1>

      <section aria-labelledby="summary-heading">
        <h2 id="summary-heading">In short</h2>
        <p>This site sets no cookies. It counts visits without identifying anyone. If you write to us, we keep your message so we can reply.</p>
      </section>

      <section aria-labelledby="collect-heading">
        <h2 id="collect-heading">What we collect</h2>
        <ul>
          <li>
            <strong>Visits.</strong> Vercel Web Analytics counts page views, the referring site, the country and the kind of device. It uses no cookies and does not
            follow you across sites.
          </li>
          <li>
            <strong>Messages.</strong> When you use the contact form we receive your name, your email address, your message and the details you chose to add. The
            form is sent through Resend, an email service, to our inbox.
          </li>
          <li>
            <strong>Server logs.</strong> Our host, Vercel, keeps short-lived request logs as part of running the site.
          </li>
        </ul>
      </section>

      <section aria-labelledby="requests-heading">
        <h2 id="requests-heading">Your data</h2>
        <p>
          To see, correct or delete what you sent us, write to{" "}
          {/* PLACEHOLDER: the public contact email is not decided */}
          <a href={`mailto:${CONTACT_EMAIL}`} data-placeholder="Contact email">
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </section>

      <div className={cta.row}>
        <Button href="/contact" as={Link} kind="secondary">
          Get in touch
        </Button>
      </div>
    </article>
  );
}
