// Gate 7 (prompt 04): nothing flashes more than three times a second (WCAG 2.3.1, general
// flash threshold, applied conservatively). Reads videos (the motion and parity captures, true
// speed at 60 fps), and in every window of a quarter of the 341 x 256 px "10 degree" area
// counts flashes: a pair of opposing changes in relative luminance of 0.1 or more (10% of the
// maximum relative luminance, 1.0, as WCAG defines it), with the darker under 0.80. Fails if any window has more than three flashes
// within any one second.
// Usage: node scripts/review/worlds-flash.mjs <video.webm> [...]
import { execFileSync } from "node:child_process";

const W = 160;
const files = process.argv.slice(2);
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
let bad = 0;
for (const file of files) {
  const probe = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", file]).toString().trim().split(",").map(Number);
  const H = Math.round((W * probe[1]) / probe[0]);
  const scale = probe[0] / W; // source px per sample px
  const raw = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-vf", `scale=${W}:${H}:flags=area,format=gray`, "-f", "rawvideo", "-"], { maxBuffer: 1 << 30 });
  const n = Math.floor(raw.length / (W * H));
  // Windows: 170 x 128 source px (a quarter of the 10-degree area), stepping by half.
  const ww = Math.max(2, Math.round(170 / scale));
  const wh = Math.max(2, Math.round(128 / scale));
  let worst = 0;
  for (let y0 = 0; y0 + wh <= H; y0 += Math.ceil(wh / 2))
    for (let x0 = 0; x0 + ww <= W; x0 += Math.ceil(ww / 2)) {
      const series = new Float32Array(n);
      for (let f = 0; f < n; f++) {
        let s = 0;
        for (let y = y0; y < y0 + wh; y++) for (let x = x0; x < x0 + ww; x++) s += lin(raw[f * W * H + y * W + x] / 255);
        series[f] = s / (ww * wh);
      }
      // Transitions: from a local extreme, a change of >= 0.1 relative luminance.
      const flips = [];
      let ref = series[0];
      let dir = 0;
      for (let f = 1; f < n; f++) {
        const v = series[f];
        const hi = Math.max(v, ref);
        const lo = Math.min(v, ref);
        if (hi - lo >= 0.1 && lo < 0.8) {
          const d = v > ref ? 1 : -1;
          if (d !== dir) flips.push(f);
          dir = d;
          ref = v;
        } else if ((dir > 0 && v > ref) || (dir < 0 && v < ref)) ref = v;
      }
      // A flash is two opposing transitions; count per 1 s window.
      for (let i = 0; i < flips.length; i++) {
        let k = i;
        while (k + 1 < flips.length && flips[k + 1] - flips[i] < 60) k++;
        worst = Math.max(worst, Math.floor((k - i + 1) / 2));
      }
    }
  const ok = worst <= 3;
  if (!ok) bad += 1;
  console.log(`${file}: at most ${worst} flash(es) in any second ${ok ? "ok" : "FAIL"}`);
}
process.exit(bad ? 1 : 0);
