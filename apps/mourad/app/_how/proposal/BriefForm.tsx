"use client";

import { useEffect, type CSSProperties, type ReactNode } from "react";
import { Button } from "@mourad/ui/Button";
import cta from "../../_site/cta.module.css";
import { BUDGETS, TIMELINES, type Field } from "../../_contact/schema";
import { useContactForm } from "../../_contact/useContactForm";
import styles from "./proposal.module.css";

const P = "brief-";

/**
 * The brief form inside the panel (19-proposal-form.md): /contact's Studio route, with the same
 * schema, server action and spam checks, the route fixed by a hidden field. Rows carry --i for the
 * stagger as the panel's content appears.
 */
export function BriefForm({ email, booking, shownAt, onClose }: { email: string; booking: string | null; shownAt: number; onClose: () => void }) {
  const { state, action, pending, errors, values, form, started, status, onSubmit, onInput, described, markShown } = useContactForm();

  // The minimum time to submit counts from when the panel opened, not from page load.
  useEffect(() => {
    if (shownAt) markShown();
  }, [shownAt]); // eslint-disable-line react-hooks/exhaustive-deps

  const row = (i: number): CSSProperties => ({ "--i": i }) as CSSProperties;
  const err = (f: Field) =>
    errors[f] ? (
      <p id={`${P}${f}-error`} className={styles.error}>
        <span className="sr-only">Error: </span>
        {errors[f]}
      </p>
    ) : null;
  const field = (f: Field, label: ReactNode, control: ReactNode) => (
    <div className={styles.field}>
      <label htmlFor={`${P}${f}`}>{label}</label>
      <span className={styles.guide} aria-hidden="true" />
      {control}
      {err(f)}
    </div>
  );
  const req = <span className={styles.req}>(required)</span>;

  return (
    <div className={styles.inner}>
      <div className={`${styles.intro} ${styles.row}`} style={row(0)}>
        <span className={styles.n}>01</span>
        <h4 id="brief-title" className={styles.title}>
          Brief
        </h4>
        {/* PLACEHOLDER: step 01's line, as on the rail */}
        <p className={styles.line} data-placeholder="Commission step: Brief">
          Tell us the problem, who it is for and when it matters.
        </p>
        <p className={styles.direct}>
          Or write to{" "}
          <a href={`mailto:${email}`} data-placeholder="Contact email">
            {email}
          </a>
        </p>
      </div>

      <button type="button" className={`${styles.close} ${styles.row}`} style={row(0)} aria-label="Close the brief form" onClick={onClose}>
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
          <path d="M4.5 4.5l11 11M15.5 4.5l-11 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>

      {state.status === "success" ? (
        <p ref={status} className={`${styles.success} ${styles.row}`} style={row(1)} role="status" tabIndex={-1}>
          Thanks, {state.name}. Your brief is with Studio. We&rsquo;ll reply by email.
        </p>
      ) : (
        <form ref={form} className={styles.form} action={action} onSubmit={onSubmit} onInput={onInput} onChange={onInput} noValidate>
          <input type="hidden" name="route" value="studio" />
          <div className={`${styles.pair} ${styles.row}`} style={row(1)}>
            {field(
              "name",
              <>Name {req}</>,
              <input id={`${P}name`} name="name" className={styles.control} autoComplete="name" spellCheck={false} defaultValue={values.name} required {...described("name", P)} />,
            )}
            {field(
              "email",
              <>Email {req}</>,
              <input
                id={`${P}email`}
                name="email"
                type="email"
                className={styles.control}
                autoComplete="email"
                spellCheck={false}
                inputMode="email"
                defaultValue={values.email}
                required
                {...described("email", P)}
              />,
            )}
          </div>
          <div className={styles.row} style={row(2)}>
            {field(
              "project",
              <>Project {req}</>,
              <input id={`${P}project`} name="project" className={styles.control} placeholder="What it is, in one line" defaultValue={values.project} required {...described("project", P)} />,
            )}
          </div>
          <div className={`${styles.pair} ${styles.row}`} style={row(3)}>
            {field(
              "timeline",
              "Timeline",
              <select id={`${P}timeline`} name="timeline" className={styles.control} defaultValue={values.timeline ?? "Not sure yet"}>
                {TIMELINES.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>,
            )}
            {field(
              "budget",
              "Budget range",
              // PLACEHOLDER: the budget brackets are the founder's to confirm
              <select id={`${P}budget`} name="budget" className={styles.control} defaultValue={values.budget ?? "Not sure yet"} data-placeholder="Budget brackets">
                {BUDGETS.map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>,
            )}
          </div>
          <div className={styles.row} style={row(4)}>
            {field(
              "message",
              <>Message {req}</>,
              <textarea id={`${P}message`} name="message" className={styles.control} rows={6} defaultValue={values.message} required {...described("message", P)} />,
            )}
          </div>

          {/* Spam: a field people never see or fill, and when the form appeared */}
          <div className={styles.trap} aria-hidden="true">
            <label htmlFor={`${P}website`}>Leave this empty</label>
            <input id={`${P}website`} name="website" tabIndex={-1} autoComplete="off" />
          </div>
          <input ref={started} type="hidden" name="startedAt" defaultValue="0" />

          <div className={`${cta.row} ${styles.row}`} style={row(5)}>
            <Button type="submit" squares="studio" aria-disabled={pending || undefined}>
              {pending ? "Sending…" : "Send brief"}
            </Button>
            {booking ? (
              <Button href={booking} kind="secondary" sign="↗" squares="studio">
                Book a call
              </Button>
            ) : null}
          </div>

          <p className={styles.live} role="alert">
            {state.status === "error" ? (
              <>
                {state.limited ? "You’ve sent several messages in a few minutes. " : null}
                Your brief didn&rsquo;t send. Please try again, or write to <a href={`mailto:${email}`}>{email}</a>.
              </>
            ) : null}
          </p>
        </form>
      )}
    </div>
  );
}
