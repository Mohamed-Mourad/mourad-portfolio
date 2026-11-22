/**
 * The hero's one material: a dark wall with the wordmark cut through it, striated light
 * inside the letters, and shafts of the same light falling from them.
 * See docs/design/morad-com/01-design-spec.md, section 5.
 */
export const vertexShader = /* glsl */ `
void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const fragmentShader = /* glsl */ `
precision highp float;

uniform vec2 uRes;        // drawing buffer size
uniform float uDpr;
uniform vec4 uRect;       // wordmark box: x, y, width, height (CSS px, y down)
uniform sampler2D uMask;  // the wordmark, white on black
uniform sampler2D uProf;  // how much letter sits above each column
uniform float uTime;
uniform float uStrength;
uniform float uPeriod;    // distance between bars, CSS px
uniform vec2 uLamp;       // the lamp behind the wall
uniform vec2 uDepth;      // a slower copy of the lamp, for edge depth and lean
uniform vec3 uTint;
uniform float uTintAmt;
uniform vec3 uGel;        // extra gel strength per arm
uniform vec3 uGelX;       // gel centers
uniform float uGelW;
uniform float uCardsY;
uniform vec3 uLabs;       // arm accents, read from the CSS tokens
uniform vec3 uStudio;
uniform vec3 uRobotics;
uniform float uShaftGain; // how bright the falling light is, before the cap

const vec3 BG = vec3(0.0471, 0.0471, 0.0510);
const vec3 PAPER = vec3(0.957, 0.957, 0.945);
// Nothing below the letters may be brighter than the field cap (#343437), so text stays AA.
const float SHAFT_CAP = 0.17;

float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x),
             mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x), f.y);
}
float mask(vec2 uv) {
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
  return texture2D(uMask, vec2(uv.x, 1.0 - uv.y)).r;
}
float gel(float x, float cx) {
  float d = (x - cx) / (uGelW * 0.5);
  return exp(-d * d);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;
  vec2 size = uRes / uDpr;
  vec2 uv = (p - uRect.xy) / uRect.zw;

  // The bars. Each has its own brightness, and a slow noise drifts up through them.
  // The period is snapped to a whole number of device pixels: a fractional one beats.
  float period = max(2.0, floor(uPeriod * uDpr + 0.5)) / uDpr;
  float col = floor(p.x / period);
  float f = fract(p.x / period);
  float line = smoothstep(0.0, 0.14, f) * (1.0 - smoothstep(0.43, 0.57, f));
  float drift = noise(vec2(col * 0.31, p.y * 0.006 + uTime * 0.07)) * 2.0 - 1.0;
  float bar = mix(0.34, 1.0, line) * (0.85 + 0.15 * hash(col)) * (1.0 + 0.1 * drift);

  // The lamp brightens what is near it, and the bars under the pointer.
  float ld = distance(p, uLamp) / size.x;
  float lamp = 1.0 + 0.3 * exp(-ld * ld * 10.0);
  float nx = (p.x - uLamp.x) / 180.0;
  float near = 1.0 + 0.12 * exp(-nx * nx);

  // Inside the letters. The wall has thickness: the inner edge facing the lamp is lit,
  // the opposite one is in shadow.
  float m = mask(uv);
  vec2 dir = uDepth - p;
  dir /= max(length(dir), 1.0);
  vec2 k = dir * 2.0 / uRect.zw;
  float lit = m * (1.0 - mask(uv - k));
  float shade = m * (1.0 - mask(uv + k));
  float ramp = mix(0.82, 1.0, smoothstep(0.05, 1.0, uv.y));
  // Gain chosen so the live name is as bright as the still it takes over from
  // (measured on the load recording: the two must not differ by a visible step).
  float letter = m * bar * ramp * lamp * near * 0.77;
  letter = letter * (1.0 - 0.55 * shade) + lit * 0.3;

  // The falling light.
  float below = p.y - (uRect.y + uRect.w);
  // The light reaches at least as far as the cards, however tall the gap above them is.
  float reach = max(size.y * 0.42, (uCardsY - uRect.y - uRect.w) * 0.9);
  float fall = step(0.0, below) * exp(-below / reach);
  float lean = -((uDepth.x - (uRect.x + uRect.z * 0.5)) / size.x) * 6.0 * clamp(below / 300.0, 0.0, 1.0);
  float px = (p.x + lean - uRect.x) / uRect.z;
  float prof = texture2D(uProf, vec2(clamp(px, 0.0, 1.0), 0.5)).r * step(0.0, px) * step(px, 1.0);
  float shaft = min(prof * fall * bar * near * uShaftGain, SHAFT_CAP);

  // The light recedes as the hero scrolls away, but comes back to full while an arm holds it:
  // an arm's color at half strength reads as dirt, not as color.
  float strength = mix(uStrength, 1.0, clamp(uTintAmt / 0.35, 0.0, 1.0));
  vec3 lightCol = mix(PAPER, uTint, uTintAmt);
  vec3 c = BG + lightCol * (letter + shaft) * strength;

  // Gels where the light reaches the cards.
  float band = smoothstep(uCardsY - 220.0, uCardsY - 20.0, p.y) * (1.0 - smoothstep(uCardsY + 80.0, uCardsY + 260.0, p.y));
  float gb = band * (0.6 + 0.4 * bar) * 0.55 * strength;
  c += uLabs * gel(p.x, uGelX.x) * gb * (0.14 + 0.31 * uGel.x);
  c += uStudio * gel(p.x, uGelX.y) * gb * (0.14 + 0.31 * uGel.y);
  c += uRobotics * gel(p.x, uGelX.z) * gb * (0.14 + 0.31 * uGel.z);

  // Film grain, stronger where there is light. Static: it is a texture, not a flicker.
  float g = hash2(gl_FragCoord.xy) - 0.5;
  c += g * 0.024 * (0.35 + m);

  gl_FragColor = vec4(c, 1.0);
}
`;
