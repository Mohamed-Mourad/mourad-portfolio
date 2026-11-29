# Review log · mourad.com v1 (prompt 10, 29 Nov 2026)

The review gates from `CLAUDE.md`, what each found, and what was done. Automated gates are scripts in `scripts/review/` and `scripts/works/`; run them against `sh scripts/review/serve.sh`.

## Automated gates

| Gate | Script | Result |
| --- | --- | --- |
| Works parity with the v7 prototype | `scripts/works/parity.mjs` | Pass. Studio exact; Labs ≤ 0.09% of pixels; Robotics ≤ 0.53% (gate 0.6%) |
| Works loop seams | `scripts/works/seams.mjs` | Pass, all three |
| Works running rules (entrance, 30/60 fps, off screen, hidden tab, Stop, reduced, no JS, chunk size) | `scripts/review/works.mjs` | Pass. Chunk 19.5 KB gz. **4× CPU throttle budget not met** (09-the-works.md, section 11) |
| JS before WebGL, every page | `scripts/review/jsbudget.mjs` | Pass: / 106 KB, /about 147, /contact 180, /privacy 147, 404 151 |
| Keyboard, every page | `scripts/review/keyboard.mjs` | Pass after fixes: skip links and inline links grown to 44 px |
| Reduced motion, every page | `scripts/review/reduced.mjs` | Pass |
| Stop motion, every page | `scripts/review/motion.mjs` | Pass |
| Band top at six widths, 100% and 200% text; forced colours | `scripts/review/bandtop.mjs` | Pass |
| Contact form, with and without JavaScript | `scripts/review/contact.mjs` | Pass after fixes (see below) |
| Route transitions | `scripts/review/transitions.mjs` | Pass |
| Chromium, Firefox, WebKit at 1440 and 390 | `scripts/review/browsers.mjs` | Pass. WebKit runs the WebGL2 pass; on software GL some phone bands fall back to their stills, as designed |
| Lighthouse (mobile, simulated) on /, /about, /contact | `screens/lighthouse-2026-11-29.json` | 100 / 100 / 100 performance, accessibility, best practices; SEO 100 with indexing on (66 with it off, by design); LCP 0.9 s; CLS 0 |

## Fixed because of a gate

- **Contact:** errors returned by the server rendered only through an effect, so never without JavaScript; now read from the action state. Validating on blur removed an error under the pointer and the layout shift swallowed the submit click; now re-checked as the visitor types. The start time reset on re-render; now written at submit.
- **Hydration:** the page's motion attribute on `<html>` was `data-motion`, the same selector the Stop motion button's boot script uses; renamed `data-page-motion`.
- **Lighthouse contrast:** sections waiting to reveal sat at 0.4 opacity below AA; they now start at 0.7 (Soft Ink 5.25:1).
- **CSP:** zod probed `new Function`; it now runs jitless.
- **Analytics:** injected only on Vercel, where its script exists.

## Skill reviews

- **`review-animations`:** not run. It can only be started by the user (`/review-animations`); it is the one open gate.
- **`web-design-guidelines`** (no must-fix): fixed the current page not marked on the Contact pill and footer links; hero About doing a full page load; the first works still lazy inside a phone's first screen; spellcheck on name and email; unbalanced headings; inline links without a hover change. Not done: a leave-page warning on the contact form (a prompt on a short form costs more than it saves); the masthead nav's single focus ring (the same as the hero nav's, by design).
- **`impeccable` critique and audit** (14/20 audit, 26/32 heuristics; "the first viewport passes the ten-second test, everything after the cards drops a level"): fixed the phone masthead wrapping the nav; the Labs–Studio edges crowding each other (now either side of the line between the dots, captions outside, the diagram up to 880 px); the footer pill pointing at /contact from /contact. Not done, because the brief pins them: /about reusing the diagram and the founder note; the 404 line "This page isn't built yet."; the content column on the left edge with open space to its right. These are questions for the founder.
- **`impeccable polish`:** five small CSS fixes: the privacy page's inline-link rule no longer underlines its pill; pretty wrapping on prose; a hover state on form fields. Copy and placeholders untouched.

## Finish review

`DESIGN.md` rewritten from the built code (impeccable `document`, scan mode, `seed: none (pinned)`), with the `.impeccable/design.json` sidecar. Stale statements removed (the card's light does not change on hover; the curtain's lines are 62% accent). Two rules renamed because their old wording no longer held: the Arm Dots Rule, and the Doors Show Only the Work Rule.
