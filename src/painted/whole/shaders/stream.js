// A stream that runs down between stones, toward us. In the mask, a pixel of it says where it is between the banks
// (red, 0.5 is the middle) and how white the painter made it (green).

const STREAM = `
// How the light lies on water that runs down with a speed of its own at each place, in units a second. Counted from the start of the
// day, neighbors would run far apart, and the threads would tear. So the water runs for some seconds in 2 pictures, and one takes
// over while the other one starts again.
float runDown(vec2 u, float speed, vec2 size, float bend) {
  const float LONG = 3.2;
  float turn = uTime / LONG;
  float light = 0.0;
  for (int i = 0; i < 2; i++) {
    float own = turn + 0.5 * float(i);
    float gone = fract(own);
    float seed = 17.0 * random(ivec2(int(floor(own)), i + 3));
    light += (1.0 - abs(2.0 * gone - 1.0)) * noise(vec2(u.x * size.x + bend + seed, (u.y - (gone - 0.5) * LONG * speed) * size.y + seed));
  }
  return light;
}

vec3 streamAt(ivec2 p, vec2 u, vec3 day, vec4 more, float mean) {
  float away = floorAway(u.y);
  float near = clamp(1.0 / away, 0.0, 1.0);
  float across = more.r - 0.5;
  // Threads of light run down with the water: faster in the middle, and faster near us.
  float speed = (1.0 - 1.6 * across * across) * mix(9.0, 26.0, near);
  float size = mix(0.45, 0.16, near);
  float bend = 2.5 * noise(vec2(u.y * 0.09, uTime * 0.15));
  float thread = runDown(u, speed, vec2(2.6, 1.0) * size, bend);
  float fine = runDown(u, speed * 1.35, vec2(6.0, 2.2) * size, -bend);
  float run = thread * 0.62 + fine * 0.38;
  // White water where the painter has it, and where it falls over a stone. It never stands still.
  float white = smoothstep(0.62 - 0.42 * more.g, 0.78 - 0.36 * more.g, run);
  day = mix(day * (0.78 + 0.34 * run), vec3(0.9, 0.97, 1.0), white * (0.35 + 0.65 * more.g));
  // Ice grows from both banks, and leaves the middle open.
  float bank = abs(across) * 2.0 + 0.3 * (noise(u / 5.0) - 0.5);
  bool isIce = uIce > 0.0 && bank > 1.0 - 0.62 * uIce;
  if (isIce) day = mix(vec3(0.7, 0.82, 0.92), vec3(0.93, 0.97, 1.0), noise(u / 4.0));
  vec3 c = lightUp(day, isIce ? 0.8 : max(mean, 0.4), 0.0, depthOf(away));
  // It catches the light of the sky.
  c = mix(c, uHaze, 0.12 * uNight + 0.1 * uLowSun);
  if (!isIce) c += uPathColor * 0.16 * smoothstep(0.62, 0.8, fine) * (0.35 + 0.65 * uPower) * (1.0 - 0.6 * uNight);
  return lampLight(c, day, u);
}
`;

export const STREAM_WATER = `${STREAM}
vec3 waterAt(ivec2 p, vec2 u, vec3 day, vec4 more, float mean) { return streamAt(p, u, day, more, mean); }
`;

// The same, with a waterfall over it. The view gives uFall: the rows where the water leaves the edge and where it lands,
// how fast it falls, and how much water there is (1 is a summer day). uBehind: the painted color of the wet rock behind.
export const WATERFALL = `${STREAM}
uniform vec4 uFall;
uniform vec3 uBehind;

vec3 fallAt(vec2 u, vec3 day, vec4 more, float far) {
  float across = more.r * 2.0 - 1.0;
  // Water that falls gets faster: in steps of time, each piece of it keeps its size.
  float seconds = sqrt(max(0.0, u.y - uFall.x) + 3.0);
  float gone = seconds - uTime * uFall.z;
  float sway = 1.6 * noise(vec2(u.y * 0.02 - uTime * 0.5, uTime * 0.2));
  float strand = noise(vec2(u.x * 1.25 + sway, gone * 0.85));
  float fine = noise(vec2(u.x * 2.6 + sway, gone * 2.1 + 40.0));
  float run = strand * 0.6 + fine * 0.4;
  // At its sides the band is thin: there the rock shows between the strands.
  float thick = 1.12 * uFall.w - abs(across) + 0.62 * (run - 0.5);
  vec3 water = mix(vec3(0.5, 0.69, 0.86), vec3(0.97, 0.99, 1.0), smoothstep(0.34, 0.62, run));
  water = mix(water, day, 0.25);
  // Near its foot it is torn into white spray.
  water = mix(water, vec3(0.95, 0.98, 1.0), 0.6 * smoothstep(60.0, 0.0, uFall.y - u.y));
  bool isIce = uIce > 0.0 && abs(across) + 0.35 * (noise(vec2(u.x * 0.9, u.y * 0.07)) - 0.5) > 1.0 - 0.7 * uIce;
  if (isIce) water = mix(vec3(0.56, 0.72, 0.87), vec3(0.95, 0.98, 1.0), noise(vec2(u.x * 1.4, u.y * 0.11)));
  vec3 c = lightUp(isIce || thick > 0.12 ? water : uBehind, 0.6, 0.0, far);
  return mix(c, uHaze, 0.1 * uNight);
}

vec3 waterAt(ivec2 p, vec2 u, vec3 day, vec4 more, float mean) {
  if (u.y < uFall.y) return fallAt(u, day, more, texelFetch(uMask, onArt(ivec2(u * uScale)), 0).g);
  // It is farther away than a brook between trees: half of it keeps still, or it would only flicker.
  return mix(streamAt(p, u, day, more, mean), lightUp(day, mean, 0.0, 0.5), uIce > 0.0 ? 0.0 : 0.5);
}
`;
