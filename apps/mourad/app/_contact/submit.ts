import "server-only";
import { Resend } from "resend";
import { contactLimiter } from "./ratelimit";
import { ContactSchema, fieldErrors, fromForm, ROUTE_LABEL, type ContactInput, type ContactState, type Route } from "./schema";

/** Messages faster than this from the form's first render are taken as automated (13-contact.md). */
export const MIN_SUBMIT_MS = 3000;

const TO: Record<Route, string | undefined> = {
  studio: process.env.CONTACT_TO_STUDIO,
  labs: process.env.CONTACT_TO_LABS,
  robotics: process.env.CONTACT_TO_ROBOTICS,
  general: process.env.CONTACT_TO_GENERAL,
};

function body(v: ContactInput): string {
  const lines = [`Route: ${ROUTE_LABEL[v.route]}`, `Name: ${v.name}`, `Email: ${v.email}`];
  if (v.project) lines.push(`Project: ${v.project}`);
  if (v.timeline) lines.push(`Timeline: ${v.timeline}`);
  if (v.budget) lines.push(`Budget: ${v.budget}`);
  if (v.company) lines.push(`Site or company: ${v.company}`);
  return `${lines.join("\n")}\n\n${v.message}\n`;
}

/** Sends through Resend; without a key in development, logs the email instead of failing. */
async function send(v: ContactInput): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  const to = TO[v.route] ?? process.env.CONTACT_TO_GENERAL;
  const from = process.env.CONTACT_FROM;
  const subject = `mourad.com: ${ROUTE_LABEL[v.route]} (${v.name})`;
  if (!key || !to || !from) {
    if (process.env.NODE_ENV === "production") throw new Error("contact: RESEND_API_KEY, CONTACT_FROM or the route's CONTACT_TO_* is not set");
    console.log(`[contact] no Resend key in development; the email would be:\nTo: ${to ?? "(unset)"}\nSubject: ${subject}\n\n${body(v)}`);
    return;
  }
  const { error } = await new Resend(key).emails.send({ from, to, replyTo: v.email, subject, text: body(v) });
  if (error) throw new Error(`contact: Resend: ${error.message}`);
}

/** The one submit path, for the server action and the route handler. */
export async function submitContact(fd: FormData, ip: string): Promise<ContactState> {
  const values = fromForm(fd);
  // the honeypot: a person never fills it. Pretend success, send nothing.
  const trap = fd.get("website");
  if (typeof trap === "string" && trap !== "") return { status: "success", name: values.name ?? "", route: (values.route as Route) ?? "general" };
  const parsed = ContactSchema.safeParse(values);
  if (!parsed.success) return { status: "invalid", errors: fieldErrors(parsed.error), values };
  const started = Number(fd.get("startedAt"));
  if (Number.isFinite(started) && started > 0 && Date.now() - started < MIN_SUBMIT_MS) return { status: "success", name: parsed.data.name, route: parsed.data.route };
  if (!(await contactLimiter.hit(ip))) return { status: "error", limited: true, values };
  try {
    await send(parsed.data);
    return { status: "success", name: parsed.data.name, route: parsed.data.route };
  } catch (e) {
    console.error(e);
    return { status: "error", values };
  }
}

/** The visitor's IP, as the host reports it. */
export function clientIp(h: Headers): string {
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}
