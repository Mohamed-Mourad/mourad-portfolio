# @mourad/figures

Isometric line figures drawn with Hairline, for the home page's How we work (`docs/design/mourad-com/16-home-v2.md`, section 4.2).

- `vendor/hairline/` is the Hairline engine, `packages/hairline/src/core` of
  [lucasmarkes/hairline](https://github.com/lucasmarkes/hairline) at commit `034f4bf9902c6adcf3cf39d82f85e6010cb4e094`,
  **unchanged** but for a first line, `// @ts-nocheck`, because it is not written for this repo's
  `noUncheckedIndexedAccess` (MIT, `vendor/hairline/LICENSE`). It is the same code as the `hairline-create` skill's `kernel.js`.
  To update it, copy those four files again and record the commit here.
- `src/figures/*.js` are figures in the `hairline-create` skill's format: they read the engine from a global `HL`
  and declare themselves with a global `hairline({ name, means, rules, range, tour, mount })`. Keep them in that
  format so the skill's own checks still run on them:
  `node .claude/skills/hairline-create/look.mjs packages/figures/src/figures/<name>.js --answer x,y,z`.
  Each figure's tour lists its stops in arm order: Labs, Studio, Robotics, then a leave.
- `src/index.ts` mounts a figure into an element: it provides `HL` and `hairline` only while the figure's module
  loads, styles the stage, and adds what the page needs around it (`point`, `leave`, `tour`, the read-out).
