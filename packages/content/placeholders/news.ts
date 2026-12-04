import type { NewsItem } from "../src/schema";

/*
  PLACEHOLDER news (16-home-v2.md, section 2). Shown only in preview builds, never in production.
  - Labs: the founder's own projects. Whether they move under Labs is his pending decision.
  - Studio: fictional and unidentifiable. No real client, no NDA work.
  - Robotics: concept work only.
  Every date here is a placeholder date.
*/
export const PLACEHOLDER_NEWS: readonly NewsItem[] = [
  {
    arm: "labs",
    kind: "Release",
    title: "DesignSpec",
    date: "2026-11-28",
    summary: "Teaches coding agents a product's design rules once, so every screen they build stays consistent.",
    href: "https://labs.mourad.com",
    brief: "Product UI: the DesignSpec web app",
    placeholder: true,
  },
  {
    arm: "studio",
    kind: "Case study",
    title: "An ordering and loyalty platform for a regional F&B group",
    date: "2026-11-20",
    summary: "One system for ordering, loyalty and branch operations, replacing three vendors.",
    href: "https://studio.mourad.com",
    brief: "Product UI over a photographic backdrop",
    placeholder: true,
  },
  {
    arm: "robotics",
    kind: "Concept",
    title: "Wall scan, first test",
    date: "2026-11-14",
    summary: "Scanning a gypsum test panel and comparing it with its drawing.",
    href: "https://robotics.mourad.com",
    brief: "Concept: point cloud of a wall panel",
    placeholder: true,
  },
  {
    arm: "labs",
    kind: "Open source",
    title: "leakproof",
    date: "2026-11-02",
    summary: "Purged and embargoed walk-forward splits, a write-once test ledger and an audit suite, for trading research.",
    href: "https://labs.mourad.com",
    brief: "Code or chart, real",
    placeholder: true,
  },
  {
    arm: "studio",
    kind: "Case study",
    title: "An operations and invoicing system for a distributor",
    date: "2026-10-24",
    summary: "Orders, stock and invoices in one place, filed to the tax authority automatically.",
    href: "https://studio.mourad.com",
    brief: "Dashboard UI over a textured backdrop",
    placeholder: true,
  },
  {
    arm: "robotics",
    kind: "Concept",
    title: "Finishing-pass planner",
    date: "2026-10-10",
    summary: "Planning trowel passes across a flat wall, in simulation.",
    href: "https://robotics.mourad.com",
    brief: "Concept: pass plan over a wall elevation",
    placeholder: true,
  },
];
