import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { WORDMARK_D, WORDMARK_VIEWBOX } from "@mourad/ui/wordmark";

/*
  The Open Graph template (15-platform.md): Shell Black, the name in its bars of light (the
  outline filled with 2 px Lamp Paper lines every 4 px over half-brightness), and the page title
  in Instrument Serif under it. 1200 × 630. The font is the self-hosted file (the WOFF from the
  same Fontsource 5.3.0 release as the site's WOFF2s; the image renderer does not read WOFF2).
*/
export const OG_SIZE = { width: 1200, height: 630 };
export const OG_ALT = "Mourad";

const W = 1040; // the wordmark's width in the image
const [vx, vy, vw, vh] = WORDMARK_VIEWBOX;
const unit = vw / W; // font units per image px
const H = Math.round((W * vh) / vw);

function wordmarkSvg(): string {
  const period = 4 * unit, line = 2 * unit;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${vx} ${vy} ${vw} ${vh}">
<defs><pattern id="b" patternUnits="userSpaceOnUse" x="${vx}" width="${period}" height="${vh * 2}">
<rect width="${period}" height="${vh * 2}" y="${vy}" fill="#f4f4f1" fill-opacity="0.5"/><rect width="${line}" height="${vh * 2}" y="${vy}" fill="#f4f4f1"/></pattern></defs>
<path transform="scale(1,-1)" d="${WORDMARK_D}" fill="url(#b)"/></svg>`;
}

async function serif(): Promise<ArrayBuffer> {
  const file = join(process.cwd(), "../../packages/ui/src/fonts/instrument-serif-latin-400-normal.woff");
  const buf = await readFile(file);
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
}

export async function ogImage(title: string): Promise<ImageResponse> {
  const src = `data:image/svg+xml;base64,${Buffer.from(wordmarkSvg()).toString("base64")}`;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#121212", padding: "72px 80px" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} width={W} height={H} alt="" />
        <div style={{ display: "flex", color: "#ecebe6", fontFamily: "Instrument Serif", fontSize: 64, lineHeight: 1.05, letterSpacing: "-0.02em" }}>{title}</div>
      </div>
    ),
    { ...OG_SIZE, fonts: [{ name: "Instrument Serif", data: await serif(), style: "normal", weight: 400 }] },
  );
}
