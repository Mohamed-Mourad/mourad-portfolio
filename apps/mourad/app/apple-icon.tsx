import { ImageResponse } from "next/og";
import { WORDMARK_D } from "@mourad/ui/wordmark";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// The wordmark's M: its first outline, x 14–651 and y 0–720 in font units (scripts/make-wordmark.mjs).
const M = WORDMARK_D.split(/(?=M)/)[0];

/** The Apple touch icon: the name's M in Lamp Paper on Wall Black (15-platform.md). */
export default function AppleIcon() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="124" height="124" viewBox="-28 -770 720 820"><path transform="scale(1,-1)" d="${M}" fill="#f4f4f1"/></svg>`;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0c0c0d" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`} width={124} height={124} alt="" />
      </div>
    ),
    size,
  );
}
