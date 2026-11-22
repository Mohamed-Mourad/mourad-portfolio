// Virtual time for motion captures. The page's clock and its animation frames are driven by
// the script, one 60 Hz frame at a time, so a capture shows true speed however slowly the
// browser draws. Use with ?fixed on the creatures, which then take one 1/60 s step per frame.
//
//   await page.addInitScript(STEPPER);   // before goto
//   await step(page, 30);                 // advance 30 frames (0.5 s)
//   await frames(page, clip, 120, dir, (i) => page.mouse.move(...));
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";

export const STEPPER = () => {
  const realNow = performance.now.bind(performance);
  const base = realNow();
  let virtual = 0;
  let queue = [];
  let id = 0;
  // Timers run on the virtual clock too (the octopus idles on setTimeout), but only after the
  // page has loaded, so the framework's own start-up is not held up.
  let timers = [];
  let timerId = 1e6;
  const realSetTimeout = window.setTimeout.bind(window);
  const realClearTimeout = window.clearTimeout.bind(window);
  let virtualTimers = false;
  window.addEventListener("load", () => {
    virtualTimers = true;
  });
  window.setTimeout = (cb, ms = 0, ...args) => {
    if (!virtualTimers || typeof cb !== "function") return realSetTimeout(cb, ms, ...args);
    timerId += 1;
    timers.push({ id: timerId, at: virtual + Math.max(0, ms), cb, args });
    return timerId;
  };
  window.clearTimeout = (handle) => {
    if (handle > 1e6) timers = timers.filter((t) => t.id !== handle);
    else realClearTimeout(handle);
  };
  const runTimers = () => {
    for (;;) {
      timers.sort((a, b) => a.at - b.at);
      const next = timers[0];
      if (!next || next.at > virtual) return;
      timers.shift();
      try {
        next.cb(...next.args);
      } catch (error) {
        console.error(error);
      }
    }
  };
  performance.now = () => base + virtual;
  window.requestAnimationFrame = (cb) => {
    id += 1;
    queue.push({ id, cb });
    return id;
  };
  window.cancelAnimationFrame = (handle) => {
    queue = queue.filter((item) => item.id !== handle);
  };
  // Pointer speed is measured from event time stamps: they must be virtual too.
  Object.defineProperty(Event.prototype, "timeStamp", { get: () => base + virtual, configurable: true });
  window.__step = (n = 1) => {
    for (let i = 0; i < n; i++) {
      virtual += 1000 / 60;
      runTimers();
      const run = queue;
      queue = [];
      const t = base + virtual;
      for (const item of run) {
        try {
          item.cb(t);
        } catch (error) {
          console.error(error);
        }
      }
    }
    return queue.length;
  };
  window.__pending = () => queue.length;
};

/** Advances the page by n frames. Returns how many frame callbacks are still waiting. */
export function step(page, n = 1) {
  return page.evaluate((count) => window.__step(count), n);
}

/**
 * Captures n consecutive frames of a page region at 60 Hz and writes them as a video.
 * `before(i)` runs before each frame (move the pointer, press a key...).
 */
export async function frames(page, clip, n, out, before) {
  const dir = `${out}.frames`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  for (let i = 0; i < n; i++) {
    if (before) await before(i);
    await step(page, 1);
    await page.screenshot({ path: `${dir}/${String(i).padStart(4, "0")}.png`, clip });
  }
  encode(dir, out);
  return dir;
}

/** Joins a folder of numbered PNG frames into a 60 fps video (webm), and removes the frames. */
export function encode(dir, out, keep = false) {
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "60", "-i", `${dir}/%04d.png`, "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "30", "-pix_fmt", "yuv420p", out]);
  if (!keep) rmSync(dir, { recursive: true, force: true });
}

/** A strip of still frames side by side (for parity sheets): ffmpeg hstack/vstack. */
export function sheet(rows, out) {
  // rows: array of arrays of png paths, all the same size within a row.
  const inputs = rows.flat();
  const args = ["-y", "-loglevel", "error"];
  for (const file of inputs) args.push("-i", file);
  let filter = "";
  let k = 0;
  const rowLabels = rows.map((row, r) => {
    const labels = row.map(() => `[${k++}:v]`).join("");
    filter += `${labels}hstack=inputs=${row.length}[r${r}];`;
    return `[r${r}]`;
  });
  filter += `${rowLabels.join("")}vstack=inputs=${rows.length}[out]`;
  args.push("-filter_complex", filter, "-map", "[out]", out);
  execFileSync("ffmpeg", args);
}
