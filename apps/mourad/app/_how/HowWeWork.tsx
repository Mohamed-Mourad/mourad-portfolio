import type { CSSProperties } from "react";
import { Section } from "../_site/Section";
import { CONTACT_EMAIL } from "../_site/contact";
import { CommissionArt } from "./commission/CommissionArt";
import { Proposal } from "./proposal/Proposal";
import styles from "./how.module.css";

/**
 * The key under the drawing names each room (Labs left, Studio right) and what it passes to the
 * other. It does not describe the arms again: the cards above do that (5 Dec 2026). PLACEHOLDER copy.
 */
const KEY = [
  { id: "labs", name: "Labs", passes: "Tools and prototypes → Studio" },
  { id: "studio", name: "Studio", passes: "Revenue → Labs" },
] as const;

/**
 * A Studio commission, step by step (diagram-design's Steps: one rail, order is the claim, one
 * focal step). PLACEHOLDER copy, from no terms the founder has set: no prices, no durations.
 */
const STEPS = [
  { n: "01", title: "Brief", text: "Tell us the problem, who it is for and when it matters." },
  { n: "02", title: "Proposal", text: "Scope, price and plan, agreed in writing before work starts.", focal: true },
  { n: "03", title: "Build", text: "In milestones, each one ending in working software you can use." },
  { n: "04", title: "Launch", text: "We hand over the code and the docs, then support it if you want us to." },
] as const;

const ALT =
  "A line drawing of two rooms in cutaway. On the left, Labs: a pegboard of tools, a 3D printer, a small robot arm smoothing a test panel, and a keyboard built into a game-controller shell on the bench. On the right, the larger Studio: a desk with two monitors, a round table with laptops and cups, an olive tree and a wall of cards. In the doorway between them, a small wheeled robot carries the controller keyboard from Labs to Studio. The chairs are pushed back; no one is in the rooms.";

/**
 * Section 02, How we work (17-how-we-work-image.md, "As built"): the cutaway drawing of the two
 * rooms at full measure, a light passing across it once from Labs to Studio, the key under it,
 * then how a Studio commission works, with "Start a project" growing into the brief form (spec 19). The drawing is traced to SVG from the founder's image and
 * has no people in it, so it claims no room and no headcount.
 */
export function HowWeWork() {
  return (
    <Section
      id="how"
      n="02"
      title={
        <>
          How we <em>work</em>
        </>
      }
      line="One team, two rooms, and what moves between them."
      linePlaceholder="How we work line"
    >
      <figure className={styles.drawing} data-light-once data-reveal-item>
        {/* The traced drawing must not be resampled: it is an SVG and its line is the point. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={styles.image} src="/how/cutaway.svg" width={1446} height={632} alt={ALT} loading="lazy" decoding="async" />
        <span className={styles.shade} aria-hidden="true" />
      </figure>

      <ul className={styles.key} role="list" aria-label="The two arms and what moves between them">
        {KEY.map((k) => (
          <li key={k.id} className={styles.keyRow} data-arm={k.id} data-placeholder={`How we work: ${k.name}`} style={{ "--accent": `var(--${k.id})` } as CSSProperties}>
            <span className={styles.keyName}>
              <span className={styles.dot} aria-hidden="true" />
              <span translate="no">{k.name}</span>
            </span>
            <span className={styles.keyPasses}>{k.passes}</span>
          </li>
        ))}
      </ul>

      <Proposal
        className={styles.commission}
        headClassName={styles.commissionHead}
        title={<h3 className={styles.commissionTitle}>How a Studio commission works</h3>}
        email={CONTACT_EMAIL}
        booking={process.env.NEXT_PUBLIC_CALCOM_STUDIO || null}
      >
        {/* The four drawings (spec 18) draw in the art band, on one canvas across the row. */}
        <div className={styles.stepsWrap}>
          <ol id="commission-steps" className={styles.steps} role="list" data-placeholder="Studio commission steps" data-reveal-item>
            {STEPS.map((s) => (
              <li key={s.n} className={styles.step} data-focal={"focal" in s ? "" : undefined}>
                <span className={styles.art} aria-hidden="true" />
                <span className={styles.stepN}>{s.n}</span>
                <span className={styles.rail} aria-hidden="true" />
                <span className={styles.stepTitle}>{s.title}</span>
                <span className={styles.stepText}>{s.text}</span>
              </li>
            ))}
          </ol>
          <CommissionArt list="commission-steps" />
        </div>
      </Proposal>
    </Section>
  );
}
