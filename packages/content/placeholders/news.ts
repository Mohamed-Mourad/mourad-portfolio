import type { NewsItem } from "../src/schema";

/*
  PLACEHOLDER news (16-home-v2.md, section 2). Shown only in preview builds, never in production.
  - Labs: the founder's own projects. Whether they move under Labs is his pending decision.
  - Studio: fictional and unidentifiable. No real client, no NDA work.
  - Labs hardware (the two robotics items): concept work only, labelled Concept.
  Every date here is a placeholder date. Each image tile's brief says what the real image must be;
  each feature tile is placeholder copy.
*/
export const PLACEHOLDER_NEWS: readonly NewsItem[] = [
  {
    arm: "labs",
    kind: "Release",
    title: "DesignSpec",
    date: "2026-11-28",
    summary: "Teaches coding agents a product's design rules once, so every screen they build stays consistent.",
    href: "https://labs.mourad.com",
    tiles: [
      { kind: "image", brief: "Web app: a product's design rules on one screen" },
      { kind: "feature", text: "Write the rules once. Every agent reads them." },
      { kind: "image", brief: "CLI checking a screen" },
      { kind: "image", brief: "Figma plugin panel" },
      { kind: "image", brief: "One screen, built with and without the rules" },
    ],
    placeholder: true,
  },
  {
    arm: "studio",
    kind: "Case study",
    title: "An ordering and loyalty platform for a regional F&B group",
    date: "2026-11-20",
    summary: "One system for ordering, loyalty and branch operations, replacing three vendors.",
    href: "https://studio.mourad.com",
    tiles: [
      { kind: "image", brief: "Ordering app, home screen, over a photographic backdrop" },
      { kind: "feature", text: "Ordering, loyalty and branches in one system." },
      { kind: "image", brief: "Loyalty card" },
      { kind: "image", brief: "Branch dashboard" },
      { kind: "image", brief: "Admin: menu and pricing" },
    ],
    placeholder: true,
  },
  {
    arm: "labs",
    kind: "Concept",
    title: "Wall scan, first test",
    date: "2026-11-14",
    summary: "Scanning a gypsum test panel and comparing it with its drawing.",
    href: "https://labs.mourad.com",
    tiles: [
      { kind: "image", brief: "Concept: point cloud of the test panel" },
      { kind: "feature", text: "Scan the wall, compare it with the drawing." },
      { kind: "image", brief: "Scan rig on its tripod" },
      { kind: "image", brief: "Concept: deviation map" },
      { kind: "image", brief: "Panel elevation beside its drawing" },
    ],
    placeholder: true,
  },
  {
    arm: "labs",
    kind: "Open source",
    title: "leakproof",
    date: "2026-11-02",
    summary: "Purged and embargoed walk-forward splits, a write-once test ledger and an audit suite, for trading research.",
    href: "https://labs.mourad.com",
    tiles: [
      { kind: "image", brief: "Diagram: purged and embargoed walk-forward splits" },
      { kind: "feature", text: "A test set you can open only once." },
      { kind: "image", brief: "Audit report" },
      { kind: "image", brief: "Ledger entry" },
      { kind: "image", brief: "Code: defining a split" },
    ],
    placeholder: true,
  },
  {
    arm: "studio",
    kind: "Case study",
    title: "An operations and invoicing system for a distributor",
    date: "2026-10-24",
    summary: "Orders, stock and invoices in one place, filed to the tax authority automatically.",
    href: "https://studio.mourad.com",
    tiles: [
      { kind: "image", brief: "Orders dashboard over a textured backdrop" },
      { kind: "feature", text: "Orders, stock and invoices in one place." },
      { kind: "image", brief: "An invoice, filed" },
      { kind: "image", brief: "Stock levels" },
      { kind: "image", brief: "Phone: a picking list" },
    ],
    placeholder: true,
  },
  {
    arm: "labs",
    kind: "Concept",
    title: "Finishing-pass planner",
    date: "2026-10-10",
    summary: "Planning trowel passes across a flat wall, in simulation.",
    href: "https://labs.mourad.com",
    tiles: [
      { kind: "image", brief: "Concept: pass plan over a wall elevation" },
      { kind: "feature", text: "Every trowel pass planned before the arm moves." },
      { kind: "image", brief: "One pass, close up" },
      { kind: "image", brief: "Coverage check" },
      { kind: "image", brief: "Simulation frame" },
    ],
    placeholder: true,
  },
];
