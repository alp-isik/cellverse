// What more than one program of the graphics card needs: the color of the empty sky, random numbers, soft noise and the
// place on the picture.
export const SKY_COLOR = "vec3(0.012, 0.016, 0.042)";
export const NOISE = `
float random(ivec3 at) {
  uvec3 q = uvec3(at + 32768) * uvec3(1597334677u, 3812015801u, 2798796415u);
  uint n = (q.x ^ q.y ^ q.z) * 1597334677u;
  n ^= n >> 15;
  n *= 2246822519u;
  n ^= n >> 13;
  return float(n >> 8) / 16777216.0;
}
// Soft noise from 0 to 1 in a space.
float noise(vec3 at) {
  ivec3 c = ivec3(floor(at));
  vec3 f = fract(at);
  f = f * f * (3.0 - 2.0 * f);
  vec4 near = vec4(random(c), random(c + ivec3(1, 0, 0)), random(c + ivec3(0, 1, 0)), random(c + ivec3(1, 1, 0)));
  vec4 far = vec4(random(c + ivec3(0, 0, 1)), random(c + ivec3(1, 0, 1)), random(c + ivec3(0, 1, 1)), random(c + ivec3(1, 1, 1)));
  vec4 row = mix(near, far, f.z);
  vec2 pair = mix(row.xz, row.yw, f.x);
  return mix(pair.x, pair.y, f.y);
}
// Hides the steps between two nearly equal dark colors.
vec3 unband(vec3 c) { return c + (random(ivec3(gl_FragCoord.xy, 7)) - 0.5) / 255.0; }
`;
// Where a line of sight meets the flat picture, about in radians. The sun is a circle there. A circle in the sky would be an egg at the
// side of a wide window.
export const ON_PICTURE = `
vec2 onPicture(vec3 way) {
  vec3 seen = mat3(viewMatrix) * way;
  return seen.xy / max(1e-4, -seen.z);
}`;
