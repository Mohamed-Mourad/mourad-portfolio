"use client";

import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { sendContact } from "./actions";
import { ContactSchema, FIELD_ORDER, fieldErrors, fromForm, type ContactState, type Field } from "./schema";

/**
 * The contact form's behavior, shared by /contact and the brief form on the home page (13-contact.md,
 * 19-proposal-form.md): the server action, the same zod check before sending, focus on the first
 * error, re-checking a field once it has shown an error, and when the form was first in front of the
 * visitor (the minimum time to submit).
 */
export function useContactForm() {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendContact, { status: "idle" });
  // Errors shown: the browser's own check when it has run, else the server's answer. The server's
  // are read straight from the action state, so they render without JavaScript too.
  const [clientErrors, setErrors] = useState<Partial<Record<Field, string>> | null>(null);
  const errors = clientErrors ?? (state.status === "invalid" ? state.errors : {});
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

  /** Restarts the minimum time to submit, for a form that was hidden until now. */
  const markShown = () => {
    mountedAt.current = Date.now();
  };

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

  const values = state.status === "invalid" || state.status === "error" ? state.values : {};
  /** aria-invalid and aria-describedby for a field that is showing an error. */
  const described = (f: Field, prefix = "") => (errors[f] ? { "aria-invalid": true as const, "aria-describedby": `${prefix}${f}-error` } : {});

  return { state, action, pending, errors, values, form, started, status, onSubmit, onInput, described, markShown };
}
