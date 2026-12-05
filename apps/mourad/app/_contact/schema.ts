import { z } from "zod";

// No eval: the site's CSP forbids it, and zod would otherwise probe for it (a logged violation).
z.config({ jitless: true });

/*
  The contact form's one schema, used by the server action, the route handler and, with
  JavaScript, the browser (13-contact.md). Every route asks for name, email and message; Studio
  adds project, timeline and budget.
*/
export const ROUTES = ["studio", "labs", "general"] as const;
export type Route = (typeof ROUTES)[number];

export const ROUTE_LABEL: Record<Route, string> = {
  studio: "work with Studio",
  labs: "talk about Labs",
  general: "something else",
};

/** Who the message is with, in the confirmation ("Your message is with Studio"). */
export const ROUTE_TEAM: Record<Route, string> = { studio: "Studio", labs: "Labs", general: "us" };

export const TIMELINES = ["As soon as possible", "In the next three months", "Later this year", "Not sure yet"] as const;
// PLACEHOLDER: the brackets are the visitor's to pick from, not claims about Mourad; the founder confirms them.
export const BUDGETS = ["Under $25k", "$25k–$75k", "$75k–$150k", "Over $150k", "Not sure yet"] as const;

// An empty field reaches the schema as undefined (fromForm), so the type error carries the same words.
const text = (label: string, max: number) =>
  z
    .string({ error: `Enter ${label}.` })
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
  })
  // Runs even when other fields failed (`when`), so every missing field shows at once.
  .refine((v) => v.route !== "studio" || !!v.project, {
    path: ["project"],
    message: "Enter a line about the project.",
    when: (payload) => typeof payload.value === "object" && payload.value !== null,
  });

export type ContactInput = z.infer<typeof ContactSchema>;
export type Field = "route" | "name" | "email" | "message" | "project" | "timeline" | "budget";
/** The order fields appear in, so focus can go to the first invalid one. */
export const FIELD_ORDER: Field[] = ["route", "name", "email", "project", "timeline", "budget", "message"];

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
