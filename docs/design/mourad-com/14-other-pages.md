# 14 · /careers, /privacy and the 404

Status: specced for prompt 10. Direction pinned; `seed: none (pinned)`. Layout: the compact masthead and the footer, except the 404 (below).

## /careers (built, switched off)

- **Roles live in `packages/content`** (MDX, zod schema: `arm`, `title`, `slug`, `summary`, `location`, `type`, `apply` as a mailto or `/contact`). Today the list is empty.
- **With no roles:** `/careers` calls `notFound()`; it is left out of the sitemap; no link to it renders anywhere (footer, about's "See open roles").
- **With roles,** in order:
  1. `h1` "Careers" and **How we hire** (one paragraph, **placeholder**).
  2. **Roles grouped by arm** (`h2` per arm with its dot): each role a row: title (Instrument Serif 1.75rem), location and type (Geist Mono, Soft Ink), summary (Geist), and "Apply for this role →" (text link to its `apply`).
  3. **How we work** (**placeholder** paragraph).
  4. **Hiring steps**: an ordered list (the order is real; no durations promised) (**placeholder**).
- Secondary CTA "Introduce yourself" → `/contact` (the "something else" route).
- Ships with the empty list. A unit test renders the page with a fixture role (`__fixtures__`) to keep the "on" state working.

## /privacy

- `h1` "Privacy". Marked **placeholder legal copy, to be reviewed before launch** (`data-placeholder` on the article).
- **Plain-language summary**: the site sets no cookies; it counts visits without identifying anyone; if you write to us, we keep your message to reply.
- **What we collect**: cookieless analytics (Vercel Web Analytics: page views, referrer, country, device class; no cookies, no cross-site tracking); contact form submissions (name, email, message and the route's fields), sent through Resend to our inbox. Server logs as the host keeps them.
- **Data requests**: write to the contact email (placeholder) to see, correct or delete what you sent.
- No cookie banner: there are no cookies.
- Type: Geist 1.0625rem/1.6 body, max 38em; `h2`s in Instrument Serif 1.75rem. Secondary CTA "Get in touch" (the footer's).

## 404 (`app/not-found.tsx`)

- **The wordmark in its light**, at the compact masthead's position and size but larger (320 px wide; 200 px below 700 px), as the home link; **one line** in Instrument Serif 2.5rem: "This page isn't built yet."; then the three arm links as a sentence ("Labs ↗, Studio ↗, Robotics ↗") and **"Back to home"** (the primary pill → `/`).
- No compact masthead (the wordmark is the page's top); the footer stays.
- A real 404 status, server-rendered, no client JavaScript needed.
- Metadata: title "Not found · Mourad", `noindex`.
