import { OG_ALT, OG_SIZE, ogImage } from "./_og/template";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = OG_ALT;

/** Open Graph image (15-platform.md). */
export default function Image() {
  return ogImage("Software for clients. Experiments in the open.");
}
