export type ArmId = "labs" | "studio" | "robotics";

export type Arm = {
  id: ArmId;
  name: string;
  host: string;
  href: string;
  /** PLACEHOLDER copy: one line on what the arm does, from CLAUDE.md and PRODUCT.md. */
  line: string;
  /** What the card's name says in place of the line, when it must say more than the line shows (Robotics: "(concept)"). */
  spoken?: string;
  /** The works' still has a label of its own drawn over it (Robotics: CONCEPT). */
  concept?: boolean;
};

export const ARMS: readonly Arm[] = [
  {
    id: "labs",
    name: "Labs",
    host: "labs.mourad.com",
    href: "https://labs.mourad.com",
    line: "Open-source work, design and product explorations, hardware experiments.",
  },
  {
    id: "studio",
    name: "Studio",
    host: "studio.mourad.com",
    href: "https://studio.mourad.com",
    line: "Client work: products, AI systems and internal systems.",
  },
  {
    id: "robotics",
    name: "Robotics",
    host: "robotics.mourad.com",
    href: "https://robotics.mourad.com",
    line: "Construction robotics for interior finishing, after the building skeleton is complete.",
    spoken: "construction robotics for interior finishing (concept)",
    concept: true,
  },
];
