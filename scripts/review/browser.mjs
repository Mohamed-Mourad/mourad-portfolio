// Shared browser launch for the review scripts. Hardware GL where the machine has it, so
// WebGL scenes draw at their real frame rate and timing can be judged (headless Chrome falls
// back to software GL otherwise, which draws slowly and makes motion look calmer than it is).
import { chromium } from "@playwright/test";

export const GPU_ARGS = ["--ignore-gpu-blocklist", "--enable-gpu", "--use-angle=d3d11", "--enable-unsafe-swiftshader"];

export function launch(options = {}) {
  return chromium.launch({ channel: "chrome", args: GPU_ARGS, ...options });
}

/** Frames per second the page actually draws, measured over `ms`. */
export async function measureFps(page, ms = 1000) {
  return page.evaluate(
    (span) =>
      new Promise((resolve) => {
        let frames = 0;
        const start = performance.now();
        const tick = (now) => {
          frames += 1;
          if (now - start < span) requestAnimationFrame(tick);
          else resolve((frames * 1000) / (now - start));
        };
        requestAnimationFrame(tick);
      }),
    ms,
  );
}

/** The WebGL renderer string, to report whether a capture ran on hardware or software GL. */
export async function glRenderer(page) {
  return page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return "no webgl2";
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  });
}
