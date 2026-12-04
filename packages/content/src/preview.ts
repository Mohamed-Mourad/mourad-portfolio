/*
  Preview placeholders (founder decision, 3 Dec 2026; 16-home-v2.md, section 2).
  With MOURAD_PREVIEW_PLACEHOLDERS=1, preview builds (pnpm dev, Vercel previews) fill a section
  with marked placeholder items so the founder can judge its layout before real work is wired in.
  They must never reach production: a production build with the switch on fails (next.config.ts),
  and a placeholder item that reaches a production render throws (here).
*/
type Env = Record<string, string | undefined>;

/** Whether this build is production: Vercel's production environment, or indexing switched on for launch. */
export function isProduction(env: Env = process.env): boolean {
  return env.VERCEL_ENV === "production" || env.MOURAD_INDEXABLE === "1";
}

/** Whether placeholders may fill sections. Throws when the switch is on in a production build. */
export function previewPlaceholders(env: Env = process.env): boolean {
  if (env.MOURAD_PREVIEW_PLACEHOLDERS !== "1") return false;
  assertNotProduction(env);
  return true;
}

/** Throws if this is a production build: placeholders never ship. */
export function assertNotProduction(env: Env = process.env): void {
  if (isProduction(env))
    throw new Error(
      "@mourad/content: MOURAD_PREVIEW_PLACEHOLDERS is on in a production build (VERCEL_ENV=production or MOURAD_INDEXABLE=1). Placeholders never ship.",
    );
}
