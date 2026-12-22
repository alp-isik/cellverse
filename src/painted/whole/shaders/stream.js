// A stream that runs down between stones, toward us. In the mask, a pixel of it says where it is between the banks
// (red, 0.5 is the middle) and how white the painter made it (green).

export const STREAM_WATER = `
vec3 waterAt(ivec2 p, vec2 u, vec3 day, vec4 more, float mean) {
  float away = floorAway(u.y);
  float near = clamp(1.0 / away, 0.0, 1.0);
  float across = more.r - 0.5;
  // Threads of light run down with the water: faster in the middle, and faster near us.
  float speed = (1.0 - 1.6 * across * across) * mix(9.0, 26.0, near);
  float size = mix(0.45, 0.16, near);
  float bend = 2.5 * noise(vec2(u.y * 0.09, uTime * 0.15));
  float thread = noise(vec2(u.x * size * 2.6 + bend, (u.y - uTime * speed) * size));
  float fine = noise(vec2(u.x * size * 6.0 - bend, (u.y - uTime * speed * 1.35) * size * 2.2));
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
