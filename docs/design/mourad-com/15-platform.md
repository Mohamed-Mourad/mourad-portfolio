# 15 · Platform

Status: specced for prompt 10.

## Metadata

- `metadataBase` from `MOURAD_SITE_URL` (default `https://mourad.com`); canonical URL per page (`alternates.canonical`).
- **Titles and descriptions, true statements only:**

  | Page | Title | Description |
  | --- | --- | --- |
  | `/` | Mourad | Mourad is one senior team in Cairo with three arms: Labs, Studio and Robotics. |
  | `/about` | About · Mourad | What Mourad believes, and how Labs, Studio and Robotics work together. |
  | `/contact` | Contact · Mourad | Write to Mourad: work with Studio, talk about Labs, or partner on Robotics. |
  | `/careers` | Careers · Mourad | Open roles across Labs, Studio and Robotics. |
  | `/privacy` | Privacy · Mourad | What mourad.com collects, and how to ask about your data. |

- **Indexing is off until launch:** `robots: { index: false, follow: false }` everywhere unless `MOURAD_INDEXABLE=1`. The same flag drives `robots.ts`.

## Open Graph images

- `next/og`, one template (`app/_og/template.tsx`): Shell Black ground, the wordmark in its bars of light (the outline path, filled with vertical 2 px lines every 4 px of Lamp Paper over a half-brightness fill, as the hero), and the page title in Instrument Serif under it. 1200 × 630.
- Fonts: the self-hosted Instrument Serif file read from disk (TTF, which the renderer needs; added beside the WOFF2 files, from the same Fontsource release, SIL OFL), never a CDN.
- One `opengraph-image.tsx` per page; `twitter:card` `summary_large_image`.

## Crawlers

- `app/robots.ts`: allow all with indexing on, disallow all with it off; points at the sitemap.
- `app/sitemap.ts`: `/`, `/about`, `/contact`, `/privacy`, and `/careers` only while roles exist.

## Analytics

- Vercel Web Analytics (`@vercel/analytics`), cookieless. Loaded after interaction-idle: a client island imports it on the first `requestIdleCallback` after the page has been interactive for 3 s, so it is never part of the JS before WebGL.

## Security headers (`next.config.ts`)

- `Content-Security-Policy`: `default-src 'self'`; `script-src 'self' 'unsafe-inline'` (the before-paint boot scripts and Next's inline runtime) plus `https://va.vercel-scripts.com`; `style-src 'self' 'unsafe-inline'`; `img-src 'self' data: blob:`; `font-src 'self'`; `connect-src 'self' https://vitals.vercel-insights.com`; `form-action 'self'`; `frame-ancestors 'none'`; `base-uri 'self'`; `object-src 'none'`. Resend is called from the server only, so it needs no browser allowance. (Nonces would let `'unsafe-inline'` go, at the cost of dynamic rendering on every page; recorded as a follow-up, not done: the pages are static.)
- `Referrer-Policy: strict-origin-when-cross-origin`; `X-Content-Type-Options: nosniff`; `Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()`; `X-Frame-Options: DENY` (with frame-ancestors, for old browsers).

## Favicon

- `app/icon.svg` kept. `app/apple-icon.tsx` renders the wordmark's M (its outline from the wordmark path, cropped to the first glyph) in Lamp Paper on Wall Black, 180 × 180.
