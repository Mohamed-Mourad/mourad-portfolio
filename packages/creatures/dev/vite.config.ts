// Parity harness, development only: never exported or shipped. `pnpm --filter @morad/creatures dev`.
import { realpathSync } from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";

const slash = (p: string) => p.split(path.sep).join("/");
const repo = slash(path.resolve(import.meta.dirname, "../../.."));
// The same Geist Mono file the app self-hosts (geist package).
const mono = slash(realpathSync(path.join(repo, "apps/morad/node_modules/geist/dist/fonts/geist-mono/GeistMono-Variable.woff2")));

export default defineConfig({
  root: import.meta.dirname,
  server: { port: 4320, strictPort: true, fs: { allow: [repo] } },
  publicDir: false,
  define: { __REPO__: JSON.stringify(repo) },
  plugins: [
    {
      name: "harness-paths",
      transformIndexHtml: (html) => html.replaceAll("__MONO__", mono).replaceAll("__REPO__", repo),
    },
  ],
});
