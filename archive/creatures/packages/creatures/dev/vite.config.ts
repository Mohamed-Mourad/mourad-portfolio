// Parity harness, development only: never exported or shipped. `pnpm --filter @mourad/creatures dev`.
import { realpathSync } from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";

const slash = (p: string) => p.split(path.sep).join("/");
const repo = slash(path.resolve(import.meta.dirname, "../../.."));
// The same Geist Mono file the app self-hosts (geist package).
const mono = slash(realpathSync(path.join(repo, "apps/mourad/node_modules/geist/dist/fonts/geist-mono/GeistMono-Variable.woff2")));

export default defineConfig({
  root: import.meta.dirname,
  // NO_HMR=1 (the review scripts): no hot reload or file watching, so an edit elsewhere in the
  // repo never reloads a page in the middle of a capture.
  server: { port: 4320, strictPort: true, fs: { allow: [repo] }, ...(process.env.NO_HMR ? { hmr: false, watch: null } : {}) },
  publicDir: false,
  define: { __REPO__: JSON.stringify(repo) },
  plugins: [
    {
      name: "harness-paths",
      transformIndexHtml: (html) => html.replaceAll("__MONO__", mono).replaceAll("__REPO__", repo),
    },
  ],
});
