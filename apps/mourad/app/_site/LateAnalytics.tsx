"use client";

import { useEffect } from "react";

/**
 * Vercel Web Analytics (cookieless), loaded after interaction-idle: 3 s after the page is
 * interactive, then on the next idle moment, in its own chunk, so it never counts toward the
 * JS before WebGL (15-platform.md). Only on Vercel, where the script is served.
 */
export function LateAnalytics() {
  useEffect(() => {
    // Only where the script exists: a production build on Vercel (which sets NEXT_PUBLIC_VERCEL_ENV).
    if (process.env.NODE_ENV !== "production" || !process.env.NEXT_PUBLIC_VERCEL_ENV) return;
    let idle = 0;
    const timer = window.setTimeout(() => {
      const go = () => void import("@vercel/analytics").then((m) => m.inject({ framework: "next" }));
      if ("requestIdleCallback" in window) idle = window.requestIdleCallback(go, { timeout: 5000 });
      else go();
    }, 3000);
    return () => {
      window.clearTimeout(timer);
      if (idle && "cancelIdleCallback" in window) window.cancelIdleCallback(idle);
    };
  }, []);
  return null;
}
