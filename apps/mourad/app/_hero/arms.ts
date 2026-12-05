export type ArmId = "labs" | "studio";

export type Arm = {
  id: ArmId;
  name: string;
  href: string;
  /** PLACEHOLDER copy: one line on what the arm does, from CLAUDE.md and PRODUCT.md. */
  line: string;
};

export const ARMS: readonly Arm[] = [
  {
    id: "labs",
    name: "Labs",
    href: "https://labs.mourad.com",
    line: "Open-source work, design and product explorations, hardware and robotics experiments.",
  },
  {
    id: "studio",
    name: "Studio",
    href: "https://studio.mourad.com",
    line: "Client work: products, AI systems and internal systems.",
  },
];
