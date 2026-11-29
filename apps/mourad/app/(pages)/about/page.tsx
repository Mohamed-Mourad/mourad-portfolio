import Link from "next/link";
import { hasRoles } from "@mourad/content";
import { CairoClock } from "../../_hero/CairoClock";
import { clockBoot } from "../../_hero/clock-boot";
import { ArmsDiagram } from "../../_sections/ArmsDiagram";
import { FounderNote } from "../../_sections/FounderNote";
import { pageMeta } from "../../_site/meta";
import site from "../../_site/site.module.css";
import cta from "../../_site/cta.module.css";
import styles from "./about.module.css";

export const metadata = pageMeta({
  title: "About · Mourad",
  description: "What Mourad believes, and how Labs, Studio and Robotics work together.",
  path: "/about",
});

// PLACEHOLDER: the principles wait for the founder's approval. Drafted from PRODUCT.md's Product Principles.
const PRINCIPLES = [
  ["Restraint is the proof.", "We would rather show finish than make claims."],
  ["Only true things.", "If we have not done it, measured it or shipped it, it is not on the page."],
  ["Finished at first paint.", "Whatever we make works before the spectacle loads."],
  ["Exploration pays forward.", "What Labs learns in the open becomes what Studio and Robotics build."],
] as const;

/** /about. Spec: docs/design/mourad-com/12-about.md. */
export default function AboutPage() {
  const roles = hasRoles();
  return (
    <>
      <section className={styles.opening} aria-labelledby="about-heading">
        {/* PLACEHOLDER: the opening statement waits for the founder's approval */}
        <h1 id="about-heading" className={styles.statement} data-placeholder="About opening statement">
          One team that builds in the <em>open</em>, for clients, and for building sites.
        </h1>
        <div className={cta.row}>
          <a className={cta.primary} href="https://studio.mourad.com">
            Start a project <span aria-hidden="true">↗</span>
            <span className="sr-only"> (opens studio.mourad.com)</span>
          </a>
          {roles ? (
            <Link className={cta.secondary} href="/careers">
              See open roles
            </Link>
          ) : null}
        </div>
      </section>

      <section className={site.section} aria-labelledby="believe-heading">
        <h2 id="believe-heading" className={site.h2}>
          What we believe
        </h2>
        <ol className={styles.principles} data-placeholder="About principles">
          {PRINCIPLES.map(([claim, line], i) => (
            <li key={claim} data-reveal-item>
              <span className={styles.num} aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <p className={styles.claim}>{claim}</p>
              <p className={styles.line}>{line}</p>
            </li>
          ))}
        </ol>
      </section>

      <ArmsDiagram id="about-arms-heading" title="The three arms, and how work moves between them" />
      <p className={styles.armLinks} data-reveal-item>
        <a href="https://labs.mourad.com" translate="no">
          Labs <span aria-hidden="true">↗</span>
        </a>
        <span aria-hidden="true">, </span>
        <a href="https://studio.mourad.com" translate="no">
          Studio <span aria-hidden="true">↗</span>
        </a>
        <span aria-hidden="true">, </span>
        <a href="https://robotics.mourad.com" translate="no">
          Robotics <span aria-hidden="true">↗</span>
        </a>
      </p>

      <FounderNote id="about-note-heading" />

      <section className={site.section} aria-labelledby="where-heading">
        <h2 id="where-heading" className={site.h2}>
          Where we work
        </h2>
        <div className={styles.where} data-reveal-item>
          <p className={styles.city} translate="no">
            Cairo
          </p>
          <CairoClock id="cairo-time-about" />
          <script dangerouslySetInnerHTML={{ __html: clockBoot("cairo-time-about") }} />
          {/* PLACEHOLDER: "with clients wherever they are" is the founder's to confirm */}
          <p className={styles.whereLine} data-placeholder="Where we work line">
            We work from Cairo with clients wherever they are.
          </p>
        </div>
      </section>
    </>
  );
}
