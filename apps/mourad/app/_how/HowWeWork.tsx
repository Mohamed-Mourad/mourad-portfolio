import { PinTrack } from "../_site/Pin";
import { Section } from "../_site/Section";
import { CONTACT_EMAIL } from "../_site/contact";
import { CommissionArt } from "./commission/CommissionArt";
import { Proposal, ProposalButton, ProposalRoot } from "./proposal/Proposal";
import styles from "./how.module.css";

/**
 * A Studio commission, step by step (diagram-design's Steps: one rail, order is the claim; the
 * current step lit, spec 22). PLACEHOLDER copy, from no terms the founder has set: no prices, no durations.
 */
const STEPS = [
  { n: "01", title: "Brief", text: "Tell us the problem, who it is for and when it matters." },
  {
    n: "02",
    title: "Proposal",
    text: "Scope, price and plan, agreed in writing before work starts.",
  },
  {
    n: "03",
    title: "Build",
    text: "In milestones, each one ending in working software you can use.",
  },
  {
    n: "04",
    title: "Launch",
    text: "We hand over the code and the docs, then support it if you want us to.",
  },
] as const;

/**
 * Section 02, How we work: how a Studio commission works, with its four drawings (spec 18), and
 * "Start a project" in the header's right-hand slot growing into the brief form (spec 19). The cutaway of the two rooms moved to
 * /about's Where we work (founder, 5 Dec 2026): app/_sections/Rooms.tsx.
 */
export function HowWeWork() {
  return (
    <ProposalRoot>
      <Section
        id="how"
        pin={{ count: STEPS.length, media: "(min-width: 700px)" }}
        title={
          <>
            How we <em>work</em>
          </>
        }
        line="A Studio commission, from your first message to launch."
        linePlaceholder="How we work line"
        aside={<ProposalButton />}
      >
        <Proposal
          className={styles.commission}
          email={CONTACT_EMAIL}
          booking={process.env.NEXT_PUBLIC_CALCOM_STUDIO || null}
        >
          {/* The four drawings (spec 18) draw in the art band, on one canvas across the row. The
              steps pin while the scroll steps through them (spec 22): with the header on wider
              screens (the section's pin), alone on phones (this one). */}
          <PinTrack count={STEPS.length} media="(max-width: 699.98px)" className={styles.stepsWrap}>
            <ol
              id="commission-steps"
              className={styles.steps}
              role="list"
              data-placeholder="Studio commission steps"
              data-reveal-item
            >
              {STEPS.map((s) => (
                <li key={s.n} className={styles.step}>
                  <span className={styles.art} aria-hidden="true" />
                  <span className={styles.stepN}>{s.n}</span>
                  <span className={styles.rail} aria-hidden="true" />
                  <span className={styles.stepTitle}>{s.title}</span>
                  <span className={styles.stepText}>{s.text}</span>
                </li>
              ))}
            </ol>
            <CommissionArt list="commission-steps" />
          </PinTrack>
        </Proposal>
      </Section>
    </ProposalRoot>
  );
}
