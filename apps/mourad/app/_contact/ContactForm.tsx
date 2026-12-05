"use client";

import { useState, type CSSProperties } from "react";
import { Button } from "@mourad/ui/Button";
import cta from "../_site/cta.module.css";
import { BUDGETS, ROUTE_LABEL, ROUTE_TEAM, ROUTES, TIMELINES, type Field, type Route } from "./schema";
import { useContactForm } from "./useContactForm";
import styles from "./contact.module.css";

const DOT: Record<Route, string> = { studio: "var(--studio)", labs: "var(--labs)", general: "var(--ink)" };

/**
 * The contact form (13-contact.md): the "I want to…" chooser as real radios, the fields for the
 * chosen route, and the states. Progressive: without JavaScript the form posts to the server
 * action and the page answers; the route's fields show by CSS (:has), not script. With
 * JavaScript it validates with the same zod schema before sending and moves focus to the first
 * error.
 */
export function ContactForm({ email, booking }: { email: string; booking: string | null }) {
  const { state, action, pending, errors, values, form, started, status, onSubmit, onInput, described } = useContactForm();
  const [route, setRoute] = useState<Route | null>(null);

  if (state.status === "success") {
    return (
      <p ref={status} className={styles.success} role="status" tabIndex={-1}>
        Thanks, {state.name}. Your message is with {ROUTE_TEAM[state.route]}. We&rsquo;ll reply by email.
      </p>
    );
  }

  const err = (f: Field) =>
    errors[f] ? (
      <p id={`${f}-error`} className={styles.error}>
        <span className="sr-only">Error: </span>
        {errors[f]}
      </p>
    ) : null;

  return (
    <form ref={form} className={styles.form} action={action} onSubmit={onSubmit} onInput={onInput} onChange={onInput} noValidate data-route={route ?? undefined}>
      <fieldset className={styles.chooser} {...(errors.route ? { "aria-describedby": "route-error" } : {})}>
        <legend className={styles.legend}>I want to…</legend>
        {ROUTES.map((r) => (
          <label key={r} className={styles.option} style={{ "--dot": DOT[r] } as CSSProperties}>
            <input type="radio" name="route" value={r} defaultChecked={values.route === r} onChange={() => setRoute(r)} required />
            <span className={styles.optionDot} aria-hidden="true" />
            <span className={styles.optionText}>{ROUTE_LABEL[r]}</span>
          </label>
        ))}
        {err("route")}
      </fieldset>

      <div className={styles.fields}>
        <div className={styles.field}>
          <label htmlFor="name">
            Name <span className={styles.req}>(required)</span>
          </label>
          <input id="name" name="name" autoComplete="name" spellCheck={false} defaultValue={values.name} required {...described("name")} />
          {err("name")}
        </div>
        <div className={styles.field}>
          <label htmlFor="email">
            Email <span className={styles.req}>(required)</span>
          </label>
          <input id="email" name="email" type="email" autoComplete="email" spellCheck={false} inputMode="email" defaultValue={values.email} required {...described("email")} />
          {err("email")}
        </div>

        <div className={styles.routeFields} data-for="studio">
          <div className={styles.field}>
            <label htmlFor="project">
              Project <span className={styles.req}>(required for Studio)</span>
            </label>
            <input id="project" name="project" defaultValue={values.project} {...described("project")} />
            {err("project")}
          </div>
          <div className={styles.pair}>
            <div className={styles.field}>
              <label htmlFor="timeline">Timeline</label>
              <select id="timeline" name="timeline" defaultValue={values.timeline ?? "Not sure yet"}>
                {TIMELINES.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className={styles.field}>
              {/* PLACEHOLDER: the budget brackets are the founder's to confirm */}
              <label htmlFor="budget">Budget range</label>
              <select id="budget" name="budget" defaultValue={values.budget ?? "Not sure yet"} data-placeholder="Budget brackets">
                {BUDGETS.map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className={styles.field}>
          <label htmlFor="message">
            Message <span className={styles.req}>(required)</span>
          </label>
          <textarea id="message" name="message" rows={8} defaultValue={values.message} required {...described("message")} />
          {err("message")}
        </div>

        {/* Spam: a field people never see or fill, and when the form appeared */}
        <div className={styles.trap} aria-hidden="true">
          <label htmlFor="website">Leave this empty</label>
          <input id="website" name="website" tabIndex={-1} autoComplete="off" />
        </div>
        <input ref={started} type="hidden" name="startedAt" defaultValue="0" />

        <div className={cta.row}>
          <Button type="submit" aria-disabled={pending || undefined}>
            {pending ? "Sending…" : "Send message"}
          </Button>
          {booking ? (
            <Button href={booking} kind="secondary" sign="↗" squares="studio" className={styles.booking}>
              Book a call
            </Button>
          ) : null}
        </div>

        <p className={styles.live} role="alert">
          {state.status === "error" ? (
            <>
              {state.limited ? "You’ve sent several messages in a few minutes. " : null}
              Your message didn&rsquo;t send. Please try again, or write to <a href={`mailto:${email}`}>{email}</a>.
            </>
          ) : null}
        </p>
      </div>
    </form>
  );
}
