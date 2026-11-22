/**
 * The hero's one material: a dark wall with the wordmark cut through it, striated light
 * inside the letters, and shafts of the same light falling from them. Near the pointer the
 * bars brighten and thicken slightly, like light through reeds.
 * See docs/design/morad-com/01-design-spec.md section 5 and 04-hero-revision.md section C.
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
uniform float uStrength;
uniform float uPeriod;    // distance between bars, CSS px
uniform vec2 uPointer;    // smoothed pointer position
uniform float uPresence;  // 0 when the pointer is away, 1 when it is on the page
uniform vec3 uTint;
uniform float uTintAmt;
uniform float uCardsY;    // top edge of the card row
uniform float uShaftGain; // how bright the falling light is, before the cap

const vec3 BG = vec3(0.0471, 0.0471, 0.0510);
const vec3 PAPER = vec3(0.957, 0.957, 0.945);
// Nothing below the letters may be brighter than the field cap, so text stays AA.
const float SHAFT_CAP = 0.17;
// The pointer's reach: a Gaussian with this sigma, in CSS px.
const float REACH = 150.0;
// The wall has thickness. Its inner edges are lit from one fixed direction, up and to the right.
const vec2 LIGHT = vec2(0.35, -0.94);

float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float mask(vec2 uv) {
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
  return texture2D(uMask, vec2(uv.x, 1.0 - uv.y)).r;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;
  vec2 size = uRes / uDpr;
  vec2 uv = (p - uRect.xy) / uRect.zw;

  // How much this pixel feels the pointer.
  vec2 away = p - uPointer;
  float near = uPresence * exp(-dot(away, away) / (2.0 * REACH * REACH));

  // The bars. The period is snapped to a whole number of device pixels: a fractional one beats.
  // Near the pointer the lit part of each bar grows from 43% to 55% of the period.
  float period = max(2.0, floor(uPeriod * uDpr + 0.5)) / uDpr;
  float col = floor(p.x / period);
  float f = fract(p.x / period);
  float lit = 0.43 + 0.12 * near;
  float line = smoothstep(0.0, 0.14, f) * (1.0 - smoothstep(lit, lit + 0.14, f));
  float bar = mix(0.5, 1.0, line) * (0.85 + 0.15 * hash(col));

  // Inside the letters.
  float m = mask(uv);
  vec2 k = LIGHT * 2.0 / uRect.zw;
  float edgeLit = m * (1.0 - mask(uv - k));
  float edgeShade = m * (1.0 - mask(uv + k));
  float ramp = mix(0.82, 1.0, smoothstep(0.05, 1.0, uv.y));
  // Gain chosen so the live name is as bright as the still it takes over from.
  float letter = m * bar * ramp * (1.0 + 0.3 * near) * 0.94;
  letter = letter * (1.0 - 0.55 * edgeShade) + edgeLit * 0.3;

  // The falling light. It reaches at least as far as the cards, however tall the gap above them.
  float below = p.y - (uRect.y + uRect.w);
  float reach = max(size.y * 0.42, (uCardsY - uRect.y - uRect.w) * 0.9);
  float fall = step(0.0, below) * exp(-below / reach);
  float px = (p.x - uRect.x) / uRect.z;
  float prof = texture2D(uProf, vec2(clamp(px, 0.0, 1.0), 0.5)).r * step(0.0, px) * step(px, 1.0);
  float shaft = min(prof * fall * bar * uShaftGain, SHAFT_CAP);

  // The light recedes as the hero scrolls away, but comes back to full while an arm holds it:
  // an arm's color at half strength reads as dirt, not as color.
  float strength = mix(uStrength, 1.0, clamp(uTintAmt / 0.16, 0.0, 1.0));
  vec3 lightCol = mix(PAPER, uTint, uTintAmt);
  vec3 c = BG + lightCol * (letter + shaft) * strength;

  // Film grain, stronger where there is light. Static: it is a texture, not a flicker.
  float g = hash2(gl_FragCoord.xy) - 0.5;
  c += g * 0.024 * (0.35 + m);

  gl_FragColor = vec4(c, 1.0);
}
`;
