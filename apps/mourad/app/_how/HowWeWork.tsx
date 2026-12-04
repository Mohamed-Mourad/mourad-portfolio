import type { CSSProperties } from "react";
import { previewPlaceholders } from "@mourad/content";
import cta from "../_site/cta.module.css";
import { Section } from "../_site/Section";
import { HowFigure } from "./HowFigure";
import styles from "./how.module.css";

/** The key beside the figure, in the figure's stop order: Labs, Studio, Robotics. PLACEHOLDER copy. */
const KEY = [
  { id: "labs", name: "Labs", role: "Explores in the open: software, design and hardware.", passes: "Tools and ideas → Studio, Robotics" },
  { id: "studio", name: "Studio", role: "Builds products and systems for clients.", passes: "Revenue → Labs" },
  { id: "robotics", name: "Robotics", role: "Concept work on machines that finish building interiors.", passes: "Concept", concept: true },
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

/**
 * Section 02, How we work (16-home-v2.md, section 4.2): an isometric line figure of how the three
 * arms relate, drawn with Hairline, and its key; then how a Studio commission works. The figure
 * is wordless (Hairline's rule 10); the key carries the words and is linked to it both ways.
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
      line="One team, three arms, and what moves between them."
      linePlaceholder="How we work line"
    >
      <div className={styles.layout} data-reveal-item>
        <HowFigure variants={previewPlaceholders()} keyId="how-key" />
        <ol id="how-key" className={styles.key} role="list" aria-label="The three arms and what moves between them">
          {KEY.map((k, i) => (
            <li key={k.id} className={styles.keyRow} data-arm={k.id} data-stop={i} style={{ "--accent": `var(--${k.id})` } as CSSProperties}>
              <button type="button" className={styles.keyButton} data-placeholder={`How we work: ${k.name}`}>
                <span className={styles.keyName}>
                  <span className={styles.dot} aria-hidden="true" />
                  <span translate="no">{k.name}</span>
                  {"concept" in k ? <span className={styles.concept}>Concept</span> : null}
                </span>
                <span className={styles.keyRole}>{k.role}</span>
                {"concept" in k ? null : <span className={styles.keyPasses}>{k.passes}</span>}
              </button>
            </li>
          ))}
        </ol>
      </div>

      <div className={styles.commission}>
        <div className={styles.commissionHead}>
          <h3 className={styles.commissionTitle}>How a Studio commission works</h3>
          <a className={cta.secondary} href="https://studio.mourad.com">
            Start a project <span aria-hidden="true">↗</span>
          </a>
        </div>
        <ol className={styles.steps} role="list" data-placeholder="Studio commission steps" data-reveal-item>
          {STEPS.map((s) => (
            <li key={s.n} className={styles.step} data-focal={"focal" in s ? "" : undefined}>
              <span className={styles.stepN}>{s.n}</span>
              <span className={styles.rail} aria-hidden="true" />
              <span className={styles.stepTitle}>{s.title}</span>
              <span className={styles.stepText}>{s.text}</span>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}
