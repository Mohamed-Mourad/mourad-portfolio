export type ArmId = "labs" | "studio" | "robotics";

export type Arm = {
  id: ArmId;
  name: string;
  host: string;
  href: string;
};

export const ARMS: readonly Arm[] = [
  { id: "labs", name: "Labs", host: "labs.morad.com", href: "https://labs.morad.com" },
  { id: "studio", name: "Studio", host: "studio.morad.com", href: "https://studio.morad.com" },
  { id: "robotics", name: "Robotics", host: "robotics.morad.com", href: "https://robotics.morad.com" },
];
