"use client";

import { useActionState, useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import cta from "../_site/cta.module.css";
import { sendContact } from "./actions";
import { BUDGETS, ContactSchema, FIELD_ORDER, fieldErrors, fromForm, ROUTE_LABEL, ROUTE_TEAM, ROUTES, TIMELINES, type ContactState, type Field, type Route } from "./schema";
import styles from "./contact.module.css";

const DOT: Record<Route, string> = { studio: "var(--studio)", labs: "var(--labs)", robotics: "var(--robotics)", general: "var(--ink)" };

/**
 * The contact form (13-contact.md): the "I want to…" chooser as real radios, the fields for the
 * chosen route, and the states. Progressive: without JavaScript the form posts to the server
 * action and the page answers; the route's fields show by CSS (:has), not script. With
 * JavaScript it validates with the same zod schema before sending and moves focus to the first
 * error.
 */
export function ContactForm({ email, booking }: { email: string; booking: string | null }) {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendContact, { status: "idle" });
  // Errors shown: the browser's own check when it has run, else the server's answer. The server's
  // are read straight from the action state, so they render without JavaScript too.
  const [clientErrors, setErrors] = useState<Partial<Record<Field, string>> | null>(null);
  const errors = clientErrors ?? (state.status === "invalid" ? state.errors : {});
  const [route, setRoute] = useState<Route | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const mountedAt = useRef(0);
  const started = useRef<HTMLInputElement>(null);
  const status = useRef<HTMLParagraphElement>(null);

  const focusFirst = (errs: Partial<Record<Field, string>>) => {
    const first = FIELD_ORDER.find((f) => errs[f]);
    if (!first || !form.current) return;
    const el = form.current.querySelector<HTMLElement>(first === "route" ? 'input[name="route"]' : `[name="${first}"]`);
    el?.focus();
  };

  // the minimum time to submit counts from when the form is in front of the visitor
  useEffect(() => {
    mountedAt.current = Date.now();
  }, []);

  // server answers: focus its first error; on success, move focus to the confirmation
  useEffect(() => {
    if (state.status === "invalid") focusFirst(state.errors);
    if (state.status === "success") status.current?.focus();
  }, [state]);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    if (pending) {
      e.preventDefault();
      return;
    }
    // written now, not rendered: React would reset a rendered value on every re-render
    if (started.current) started.current.value = String(mountedAt.current);
    const parsed = ContactSchema.safeParse(fromForm(new FormData(e.currentTarget)));
    if (parsed.success) {
      setErrors(null);
      return;
    }
    e.preventDefault();
    const errs = fieldErrors(parsed.error);
    setErrors(errs);
    focusFirst(errs);
  };

  // once a field has shown an error, it is checked again as the visitor types: not on blur, where
  // removing an error would move the button out from under a click on it
  const onInput = (e: FormEvent<HTMLFormElement>) => {
    const name = (e.target as unknown as HTMLInputElement).name as Field;
    if (!name || !(name in errors) || !form.current) return;
    const parsed = ContactSchema.safeParse(fromForm(new FormData(form.current)));
    const now = parsed.success ? {} : fieldErrors(parsed.error);
    setErrors({ ...errors, [name]: now[name] });
  };

  if (state.status === "success") {
    return (
      <p ref={status} className={styles.success} role="status" tabIndex={-1}>
        Thanks, {state.name}. Your message is with {ROUTE_TEAM[state.route]}. We&rsquo;ll reply by email.
      </p>
    );
  }

  const values = state.status === "invalid" || state.status === "error" ? state.values : {};
  const err = (f: Field) =>
    errors[f] ? (
      <p id={`${f}-error`} className={styles.error}>
        <span className="sr-only">Error: </span>
        {errors[f]}
      </p>
    ) : null;
  const described = (f: Field) => (errors[f] ? { "aria-invalid": true as const, "aria-describedby": `${f}-error` } : {});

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

        <div className={styles.routeFields} data-for="robotics">
          <div className={styles.field}>
            <label htmlFor="company">
              Site or company <span className={styles.req}>(required for Robotics)</span>
            </label>
            <input id="company" name="company" autoComplete="organization" defaultValue={values.company} {...described("company")} />
            {err("company")}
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
          <button className={cta.primary} type="submit" aria-disabled={pending || undefined}>
            {pending ? "Sending…" : "Send message"}
          </button>
          {booking ? (
            <a className={`${cta.secondary} ${styles.booking}`} href={booking}>
              Book a call <span aria-hidden="true">↗</span>
            </a>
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
