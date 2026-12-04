export type ArmId = "labs" | "studio";

export type Arm = {
  id: ArmId;
  name: string;
  host: string;
  href: string;
  /** PLACEHOLDER copy: one line on what the arm does, from CLAUDE.md and PRODUCT.md. */
  line: string;
};

export const ARMS: readonly Arm[] = [
  {
    id: "labs",
    name: "Labs",
    host: "labs.mourad.com",
    href: "https://labs.mourad.com",
    line: "Open-source work, design and product explorations, hardware and robotics experiments.",
  },
  {
    id: "studio",
    name: "Studio",
    host: "studio.mourad.com",
    href: "https://studio.mourad.com",
    line: "Client work: products, AI systems and internal systems.",
  },
];
