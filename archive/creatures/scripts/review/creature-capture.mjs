// The creature captures shared by the reference set (the prototypes) and the parity set (the
// app). Everything runs on virtual 60 Hz time (stepper.mjs), so timing is true speed.
import { copyFileSync, mkdirSync, rmSync } from "node:fs";
import { encode, step } from "./stepper.mjs";

/** The pointer path used for every hover capture, as a function of the frame and the card's boxes. */
export function pathAt(i, card, slot) {
  const cx = slot.x + slot.width / 2;
  const sy = slot.y;
  const h = slot.height;
  const w = Math.min(slot.width, 405);
  const lerp = (a, b, t) => a + (b - a) * Math.min(1, Math.max(0, t));
  if (i < 20) return [cx, card.y - 40];
  if (i < 30) return [cx, lerp(card.y - 40, card.y + 12, (i - 20) / 10)];
  if (i < 90) return [lerp(cx, cx + 0.25 * w, (i - 30) / 60), lerp(card.y + 12, sy + 0.4 * h, (i - 30) / 60)];
  if (i < 150) return [lerp(cx + 0.25 * w, cx - 0.2 * w, (i - 90) / 60), lerp(sy + 0.4 * h, sy + 0.62 * h, (i - 90) / 60)];
  if (i < 210) return [cx - 0.2 * w, sy + 0.62 * h];
  // a fast stroke across the creature: about 3 000 px/s
  if (i < 216) return [lerp(cx - 0.45 * w, cx + 0.45 * w, (i - 210) / 6), sy + 0.5 * h];
  if (i < 300) return [cx + 0.45 * w, sy + 0.5 * h];
  return [cx + 0.45 * w, card.y + card.height + 60];
}

/** Settles the scene: n frames of virtual time with nothing touching it. */
export async function settle(page, n = 720) {
  for (let done = 0; done < n; done += 120) await step(page, Math.min(120, n - done));
}

/**
 * The reference set for one creature: rest, three stills while the pointer moves, a video of
 * enter, life, a fast stroke, leave and settle, all at the slot's box.
 */
export async function captureCreature(page, { card, slot, out, name, video = true, keepFrames = false }) {
  const cardBox = await card.boundingBox();
  const slotBox = await slot.boundingBox();
  const clip = { x: Math.floor(slotBox.x), y: Math.floor(slotBox.y), width: Math.round(slotBox.width), height: Math.round(slotBox.height) };
  await page.mouse.move(cardBox.x + cardBox.width / 2, cardBox.y - 80);
  await settle(page);
  await page.screenshot({ path: `${out}/${name}-rest.png`, clip });
  const stills = { 60: "hover-1", 140: "hover-2", 240: "hover-3" };
  const total = 420;
  const before = async (i) => {
    const [x, y] = pathAt(i, cardBox, slotBox);
    await page.mouse.move(x, y);
  };
  const dir = `${out}/${name}-hover.frames`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  for (let i = 0; i < total; i++) {
    await before(i);
    await step(page, 1);
    if (video) await page.screenshot({ path: `${dir}/${String(i).padStart(4, "0")}.png`, clip });
    if (stills[i]) {
      if (video) copyFileSync(`${dir}/${String(i).padStart(4, "0")}.png`, `${out}/${name}-${stills[i]}.png`);
      else await page.screenshot({ path: `${out}/${name}-${stills[i]}.png`, clip });
    }
  }
  if (video) encode(dir, `${out}/${name}-hover.webm`, keepFrames);
  else rmSync(dir, { recursive: true, force: true });
  return { clip, frames: keepFrames ? dir : null };
}
