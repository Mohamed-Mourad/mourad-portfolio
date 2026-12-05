import type { CSSProperties } from "react";
import Link from "next/link";
import { Button } from "@mourad/ui/Button";
import { notFound } from "next/navigation";
import { roles, type Role } from "@mourad/content";
import { pageMeta } from "../../_site/meta";
import site from "../../_site/site.module.css";
import cta from "../../_site/cta.module.css";
import styles from "./careers.module.css";

export const metadata = pageMeta({
  title: "Careers · Mourad",
  description: "Open roles across Labs and Studio.",
  path: "/careers",
});

const ARM_NAME = { labs: "Labs", studio: "Studio" } as const;

/**
 * /careers: built, and off while there are no roles. With none it is a real 404, it is out of the
 * sitemap, and nothing links to it. Spec: docs/design/mourad-com/14-other-pages.md.
 */
export default function CareersPage() {
  const list = roles();
  if (list.length === 0) notFound();
  const byArm = (["labs", "studio"] as const).map((arm) => [arm, list.filter((r) => r.arm === arm)] as const).filter(([, rs]) => rs.length);
  return (
    <>
      <section className={styles.opening} aria-labelledby="careers-heading">
        <h1 id="careers-heading" className={styles.heading}>
          Careers
        </h1>
        {/* PLACEHOLDER: how we hire, in the founder's words */}
        <p className={styles.lede} data-placeholder="How we hire">
          We hire senior people who want to work across exploration, client work and hardware.
        </p>
      </section>
      {byArm.map(([arm, rs]) => (
        <section key={arm} className={site.section} aria-labelledby={`roles-${arm}`}>
          <h2 id={`roles-${arm}`} className={styles.arm} style={{ "--accent": `var(--${arm})` } as CSSProperties}>
            <span className={styles.dot} aria-hidden="true" />
            {ARM_NAME[arm]}
          </h2>
          <ul className={styles.roles} role="list">
            {rs.map((r: Role) => (
              <li key={r.slug} className={styles.role} data-reveal-item>
                <h3 className={styles.title}>{r.title}</h3>
                <p className={styles.meta}>
                  {r.location} · {r.type}
                </p>
                <p className={styles.summary}>{r.summary}</p>
                <a className={styles.apply} href={r.apply}>
                  Apply for this role <span aria-hidden="true">→</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section className={site.section} aria-labelledby="how-heading">
        <h2 id="how-heading" className={site.h2}>
          How we work
        </h2>
        {/* PLACEHOLDER: how we work, in the founder's words */}
        <p className={styles.lede} data-placeholder="How we work">
          One senior team across two arms, working from Cairo.
        </p>
      </section>
      <section className={site.section} aria-labelledby="steps-heading">
        <h2 id="steps-heading" className={site.h2}>
          Hiring steps
        </h2>
        {/* PLACEHOLDER: the real steps, in order; no durations are promised */}
        <ol className={styles.steps} data-placeholder="Hiring steps">
          <li>You write to us.</li>
          <li>We talk.</li>
          <li>We work on something small together.</li>
          <li>We decide together.</li>
        </ol>
        <div className={cta.row}>
          <Button href="/contact" as={Link} kind="secondary">
            Introduce yourself
          </Button>
        </div>
      </section>
    </>
  );
}
