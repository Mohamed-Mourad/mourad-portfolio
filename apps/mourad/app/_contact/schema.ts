import { z } from "zod";

// No eval: the site's CSP forbids it, and zod would otherwise probe for it (a logged violation).
z.config({ jitless: true });

/*
  The contact form's one schema, used by the server action, the route handler and, with
  JavaScript, the browser (13-contact.md). Every route asks for name, email and message; Studio
  adds project, timeline and budget; Robotics adds site or company.
*/
export const ROUTES = ["studio", "labs", "robotics", "general"] as const;
export type Route = (typeof ROUTES)[number];

export const ROUTE_LABEL: Record<Route, string> = {
  studio: "work with Studio",
  labs: "talk about Labs",
  robotics: "partner on Robotics",
  general: "something else",
};

/** Who the message is with, in the confirmation ("Your message is with Studio"). */
export const ROUTE_TEAM: Record<Route, string> = { studio: "Studio", labs: "Labs", robotics: "Robotics", general: "us" };

export const TIMELINES = ["As soon as possible", "In the next three months", "Later this year", "Not sure yet"] as const;
// PLACEHOLDER: the brackets are the visitor's to pick from, not claims about Mourad; the founder confirms them.
export const BUDGETS = ["Under $25k", "$25k–$75k", "$75k–$150k", "Over $150k", "Not sure yet"] as const;

const text = (label: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, `Enter ${label}.`)
    .max(max, `Keep ${label} under ${max} characters.`);

export const ContactSchema = z
  .object({
    route: z.enum(ROUTES, { error: "Choose what you want to do." }),
    name: text("your name", 120),
    email: z.email({ error: "Enter an email address like name@example.com." }).max(200),
    message: text("a message", 5000),
    project: z.string().trim().max(200).optional(),
    timeline: z.enum(TIMELINES).optional(),
    budget: z.enum(BUDGETS).optional(),
    company: z.string().trim().max(200).optional(),
  })
  .superRefine((v, ctx) => {
    if (v.route === "studio" && !v.project) ctx.addIssue({ code: "custom", path: ["project"], message: "Enter a line about the project." });
    if (v.route === "robotics" && !v.company) ctx.addIssue({ code: "custom", path: ["company"], message: "Enter the site or company." });
  });

export type ContactInput = z.infer<typeof ContactSchema>;
export type Field = "route" | "name" | "email" | "message" | "project" | "timeline" | "budget" | "company";
/** The order fields appear in, so focus can go to the first invalid one. */
export const FIELD_ORDER: Field[] = ["route", "name", "email", "project", "timeline", "budget", "company", "message"];

/** Reads the form's fields (empty strings become undefined, so optional fields stay optional). */
export function fromForm(fd: FormData): Record<string, string | undefined> {
  const get = (k: string) => {
    const v = fd.get(k);
    return typeof v === "string" && v.trim() !== "" ? v : undefined;
  };
  return Object.fromEntries(FIELD_ORDER.map((k) => [k, get(k)]));
}

/** The first message per field. */
export function fieldErrors(error: z.ZodError): Partial<Record<Field, string>> {
  const out: Partial<Record<Field, string>> = {};
  for (const issue of error.issues) {
    const k = issue.path[0] as Field | undefined;
    if (k && !out[k]) out[k] = issue.message;
  }
  return out;
}

export type ContactState =
  | { status: "idle" }
  | { status: "invalid"; errors: Partial<Record<Field, string>>; values: Record<string, string | undefined> }
  | { status: "success"; name: string; route: Route }
  | { status: "error"; limited?: boolean; values: Record<string, string | undefined> };
