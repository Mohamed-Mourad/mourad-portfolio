# 13 · /contact

Status: specced for prompt 10. Direction pinned; `seed: none (pinned)`. Layout: the compact masthead and the footer.

**Job:** one form that routes to the right arm. Primary "Send message"; secondary "Book a call" on the Studio route only, and only when a booking link exists (`NEXT_PUBLIC_CALCOM_STUDIO`; the founder will build a custom booking page later, so today it is hidden).

## Content, in order

1. `h1` "Get in touch" (Instrument Serif, the about page's statement size, smaller: `clamp(2.5rem, 1.6rem + 3vw, 4rem)`).
2. **The chooser**: a `fieldset` with the legend "I want to…" (Geist 1.25rem). Four real radios, styled as large type-led options, one per row:
   - "work with Studio" (Studio's dot)
   - "talk about Labs" (Labs' dot)
   - "partner on Robotics" (Robotics' dot)
   - "something else" (a Warm Paper Ink dot)
   Each option: Instrument Serif 2rem (1.5rem below 700 px), at least 56 px tall, the dot 6 px before the text. Unchecked options are Soft Ink; the checked one is Warm Paper Ink with its dot filled and a 1 px Warm Paper Ink underline under the text. No boxes, no pills. The radio itself is visually hidden but real; focus shows the double ring around the whole option. The default is none checked; the form's route-specific fields appear once one is chosen (with JavaScript) and all show without it.
3. **The form for the chosen route:**
   - Every route: **Name**, **Email**, **Message**.
   - Studio adds **Project** (what it is, one line), **Timeline** (select: "As soon as possible", "In the next three months", "Later this year", "Not sure yet") and **Budget range** (select: "Under $25k", "$25k–$75k", "$75k–$150k", "Over $150k", "Not sure yet").  *These are the visitor's own ranges to pick from, not claims about Mourad; the founder confirms the brackets* (**placeholder**).
   - Robotics adds **Site or company**.
   - Fields: labels above inputs (Geist 0.875rem 500, Warm Paper Ink); inputs 48 px tall, Shell Black ground, 1 px Control Border Grey border (3.8:1, the non-text contrast minimum), radius 0 (square, like the cards), Geist 1rem; focus is the double ring. Message is a textarea, 8 rows.
   - A **honeypot** field ("Leave this empty", visually hidden, `tabindex=-1`, `autocomplete=off`) and a hidden **started-at** timestamp.
   - **Send message**: the primary pill (Lamp Paper fill, Wall Black text). "Book a call ↗" beside it on the Studio route when the link is set.
4. **Direct contact:** "Or write to hello@mourad.com" (placeholder email) and "Cairo", in Geist, Soft Ink.

## Submission

- A Next.js **server action** (progressive enhancement: the form posts without JavaScript; the server action's form `action` works without client JS). A **route handler** `POST /api/contact` exists as a fallback for clients that post directly (and for tests).
- **Validation:** one zod schema (`app/contact/schema.ts`) used on the server and, with JavaScript, on submit in the browser; a field that has shown an error is checked again as the visitor types (not on blur: removing an error on blur moves the button out from under a click on it).
- **Spam:** the honeypot (any value: pretend success, send nothing); a minimum time to submit of 3 s from `started-at`; a per-IP rate limit of 5 per 10 minutes, in memory behind a `RateLimiter` interface so it can move to KV.
- **Email:** Resend, to `CONTACT_TO_STUDIO`, `CONTACT_TO_LABS`, `CONTACT_TO_ROBOTICS` or `CONTACT_TO_GENERAL`, from `CONTACT_FROM`, with `RESEND_API_KEY`; reply-to is the visitor. All documented in `apps/mourad/.env.example`. Without a key in development, the email is logged to the console instead.

## States

| State | What shows |
| --- | --- |
| Idle | The form |
| Submitting | The button reads "Sending…" and is `aria-disabled`; fields stay editable |
| Field errors | Inline under each field (Geist 0.875rem, Warm Paper Ink, preceded by "Error:" for screen readers), the field `aria-invalid` and `aria-describedby` its message; focus moves to the first invalid field |
| Success | The form is replaced by an inline confirmation in a polite live region: "Thanks, {name}. Your message is with {Studio / Labs / Robotics / us}. We’ll reply by email." No reply-time promise, and no claim about reading every message. |
| Error | "Your message didn't send. Please try again, or write to hello@mourad.com." in an assertive live region; the form keeps its values |
| Rate-limited | The error state's wording, with "You've sent several messages in a few minutes." first |

## Layout

≥ 1024 px: the chooser in the left 5 of 12 columns, the form in the right 6 (one column gap), the direct contact under the chooser. Below: one column, chooser then form. At 390 every field is full width.

## Motion

None beyond the page reveal and the CSS state changes (160 ms in, 200 ms out). Showing route fields is instant (no height animation: it would move the field under the pointer).

## Accessibility

Labels for every field; required fields marked "(required)" in text, not by colour or an asterisk alone; `autocomplete` on name and email; errors linked with `aria-describedby`; the status line is a live region; works by keyboard (arrow keys move between radios). Forced colours: the radios' state shows with a `CanvasText` underline.
