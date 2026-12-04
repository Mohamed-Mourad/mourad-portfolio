import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import path from "node:path";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    settings: { next: { rootDir: path.join(import.meta.dirname, "apps/mourad") } },
    // App Router only: there is no pages directory for this rule to read.
    rules: { "@next/next/no-html-link-for-pages": "off" },
  },
  globalIgnores(["**/.next/**", "**/next-env.d.ts", "**/node_modules/**", ".claude/**", ".impeccable/**", "archive/**", "docs/archive/**", "prompts/archive/**", "packages/figures/vendor/**"]),
]);
