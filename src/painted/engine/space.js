// The stars and the milky way as shader code, for the sky over a place (sky/shader.js) and for the space behind the globe
// (world/globe/globe-shader.js). way is a direction to the stars: x to the point where the sun stands in spring, z to the
// pole of the sky. It needs TOOLS of shader-tools.js.

export const SPACE = `
float starRandom(ivec3 cell, int salt) { return random(ivec2(cell.x * 131 + cell.z * 71 + salt, cell.y * 97 - cell.z * 53 + salt * 7)); }

// The many small stars. size: how many pixels one radian has.
vec3 smallStarsAt(vec3 way, float size) {
  vec3 light = vec3(0.0);
  for (int i = 0; i < 2; i++) {
    float cells = i == 0 ? 46.0 : 17.0;
    ivec3 cell = ivec3(floor(way * cells));
    if (starRandom(cell, 3 + i) > (i == 0 ? 0.36 : 0.13)) continue;
    vec3 star = normalize((vec3(cell) + 0.2 + 0.6 * vec3(starRandom(cell, 11), starRandom(cell, 23), starRandom(cell, 37))) / cells);
    float away = length(cross(way, star)) * size;
    float bright = i == 0 ? 0.16 + 0.42 * pow(starRandom(cell, 51), 3.0) : 0.55 + 0.45 * starRandom(cell, 51);
    vec3 tint = mix(vec3(0.72, 0.83, 1.0), vec3(1.0, 0.86, 0.68), starRandom(cell, 71));
    light += tint * bright * (1.0 - smoothstep(0.35, i == 0 ? 0.95 : 1.25, away));
    if (i == 1) light += tint * bright * 0.16 * exp(-away / 2.6);
  }
  return light;
}

// The milky way: a band around the whole sky, where it really is, with clouds of light and dark lanes.
vec3 milkyWayAt(vec3 way) {
  const vec3 POLE = vec3(-0.868, -0.198, 0.456), START = vec3(-0.055, -0.873, -0.484);
  float side = dot(way, POLE);
  float along = atan(dot(way, cross(POLE, START)), dot(way, START));
  vec2 at = vec2(along * 7.0, side * 9.0);
  float cloud = noise(at * 1.1 + 5.0) * 0.5 + noise(at * 2.9 + 40.0) * 0.3 + noise(at * 7.0) * 0.2;
  float core = exp(-along * along * 0.55);
  float band = exp(-pow(side / (0.13 + 0.07 * core), 2.0));
  float lane = 1.0 - 0.8 * exp(-pow((side + 0.02 - 0.05 * (noise(at * 0.8 + 90.0) - 0.5)) / 0.035, 2.0)) * smoothstep(0.3, 0.65, noise(at * 1.7 + 17.0));
  vec3 tint = mix(vec3(0.3, 0.38, 0.62), vec3(0.62, 0.5, 0.52), core);
  return tint * band * pow(cloud, 1.6) * lane * (0.34 + 0.5 * core);
}
`;
