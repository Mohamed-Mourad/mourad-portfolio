import type { NextConfig } from "next";
import path from "node:path";

/*
  Security headers (docs/design/mourad-com/15-platform.md). 'unsafe-inline' for scripts covers the
  before-paint boot scripts and Next's inline runtime on static pages; nonces would need every page
  rendered per request. Resend is called from the server only, so the browser needs no allowance.
*/
const dev = process.env.NODE_ENV !== "production";

/*
  Preview placeholders never ship (16-home-v2.md, section 2): a production build with the switch on
  fails here, before anything renders. @mourad/content also throws if one reaches a render.
*/
if (process.env.MOURAD_PREVIEW_PLACEHOLDERS === "1" && (process.env.VERCEL_ENV === "production" || process.env.MOURAD_INDEXABLE === "1"))
  throw new Error("MOURAD_PREVIEW_PLACEHOLDERS=1 in a production build. Placeholders never ship: unset it.");
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""} https://va.vercel-scripts.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self' https://vitals.vercel-insights.com${dev ? " ws:" : ""}`,
  "form-action 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  transpilePackages: ["@mourad/ui", "@mourad/three", "@mourad/render", "@mourad/content"],
  turbopack: { root: path.join(__dirname, "../..") },
  outputFileTracingRoot: path.join(__dirname, "../.."),
  poweredByHeader: false,
  /*
    Dev only: Next blocks /_next/* and the HMR socket for any origin other than localhost, so the page
    loads through a tunnel but never hydrates (no animation, no hover JS). Allow ngrok tunnels.
  */
  allowedDevOrigins: ["*.ngrok-free.app", "*.ngrok-free.dev", "*.ngrok.app", "*.ngrok.io"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: CSP },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
