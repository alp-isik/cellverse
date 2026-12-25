// The colors of the Earth: the clean Earth of NASA with the snow of the month, the clouds of yesterday with their shadow, the shine
// of the sun on the sea, and the night with its cities. From near, sharp parts lie over the maps of the whole world, the clouds go and
// the land gets a bit more light. Directions are the ones of sphere.js.
import { NOISE } from "./shader-tools.js";
import { TILE_SHADER } from "./tile-store.js";

export const EARTH_VERTEX = `
out vec3 vPoint;
void main() {
  vPoint = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

export const EARTH_FRAGMENT = `
in vec3 vPoint;
out vec4 color;
// uSeasons: how much snow and ice lies in each month, 12 maps under each other.
uniform sampler2D uEarth, uLights, uSeasons, uPhoto;
// How much of the photo of the clouds shows.
uniform float uPhotoShare;
uniform vec3 uSun;
// 0.0 is the middle of January.
uniform float uMonth;
const float PI = 3.14159265;
${NOISE}
${TILE_SHADER}
float lightness(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }

float snowIn(vec2 uv, float month) {
  const float ROWS = 360.0;
  float row = clamp(uv.y, 0.5 / ROWS, 1.0 - 0.5 / ROWS);
  return textureLod(uSeasons, vec2(uv.x, (month + row) / 12.0), 0.0).r;
}

// The snow and the ice that lie in this month, with a loose edge.
float snowAt(vec2 uv, vec3 n) {
  float month = mod(uMonth, 12.0);
  float lying = mix(snowIn(uv, floor(month)), snowIn(uv, mod(floor(month) + 1.0, 12.0)), fract(month));
  float loose = noise(n * 60.0) * 0.5 + noise(n * 165.0) * 0.3 + noise(n * 350.0) * 0.2;
  return smoothstep(0.1, 0.9, lying + 0.5 * (loose - 0.5)) * (0.85 + 0.3 * loose);
}

// The clean Earth through the air: its colors are quieter, the forests are olive, and brown in the winter of the north and the south.
vec3 groundAt(vec3 ground, float up) {
  float green = max(0.0, ground.g - max(ground.r, ground.b));
  float winter = 0.5 + 0.5 * cos(uMonth / 6.0 * PI) * sign(up);
  winter *= smoothstep(0.55, 0.78, abs(up));
  ground += green * mix(vec3(0.55, -0.2, 0.1), vec3(1.5, -0.35, 0.4), winter);
  return mix(vec3(lightness(ground)), ground, mix(0.85, 0.6, winter)) * 1.12;
}

// The photo of the day, and in a how much of it lies over the clean Earth: only what is white, so the clouds and the snow. The rest
// is calmer in the clean Earth, which has no lines between the strips of the satellite. Sand is bright too, but never white.
vec4 cloudsAt(vec2 uv, float up, float sea, vec2 stepX, vec2 stepY) {
  vec4 photo = textureGrad(uPhoto, uv, stepX, stepY);
  float white = min(photo.r, min(photo.g, photo.b));
  // The sun shines in the sea in grey strips, under the satellite and around the latitude where the sun is highest.
  float strips = sea * exp(-pow((up - uSun.y) / 0.36, 2.0));
  float cover = smoothstep(mix(0.2, 0.44, strips), mix(0.62, 0.84, strips), white);
  return vec4(mix(vec3(lightness(photo.rgb)), photo.rgb, 0.6), cover * photo.a * uPhotoShare);
}

// The light in the air along the line between day and night: warm, then rose, then the last blue.
vec3 twilightAt(float height) {
  vec3 at = (vec3(height) - vec3(0.05, -0.03, -0.11)) / vec3(0.07, 0.055, 0.09);
  vec3 band = exp(-at * at);
  return vec3(0.2, 0.115, 0.065) * band.x + vec3(0.115, 0.06, 0.075) * band.y + vec3(0.025, 0.05, 0.1) * band.z;
}

// The map of Sentinel-2 in the colors of the one of NASA.
vec3 likeNasa(vec3 c) { return c; }

// Lays the sharp parts over the maps of the whole world, the finest last. a: the lights of the cities.
vec4 sharpen(vec4 map, vec2 uv, float mercator, float share) {
  for (int level = 0; level < GROUND_LEVELS; level++) {
    vec4 at = findTile(level, uv, mercator);
    if (at.w > 0.0) {
      vec3 part = textureLod(uGround, at.xyz, 0.0).rgb;
      if (level < LAND_LEVELS) {
        map.a = mix(map.a, textureLod(uLamps, at.xyz, 0.0).r, at.w * share);
      } else {
        part = likeNasa(part);
      }
      map.rgb = mix(map.rgb, part, at.w * share);
    }
  }
  return map;
}

void main() {
  vec3 n = normalize(vPoint);
  vec3 toEye = normalize(cameraPosition - n);
  float facing = max(0.0, dot(n, toEye));
  float height = dot(n, uSun);
  // How far we are from the ground: 3.7 when the whole Earth shows.
  float up = length(cameraPosition) - 1.0;
  float thin = 1.0 - 0.45 * smoothstep(1.7, 1.0, up) - 0.55 * smoothstep(1.0, 0.45, up);
  vec2 uv = vec2(atan(n.x, n.z) / (2.0 * PI) + 0.5, 0.5 - asin(clamp(n.y, -1.0, 1.0)) / PI);
  // At longitude 180 the map starts again: there the step to the next pixel is the short one. A bit sharper than smooth.
  vec2 stepX = dFdx(uv), stepY = dFdy(uv);
  stepX.x -= round(stepX.x);
  stepY.x -= round(stepY.x);
  stepX *= 0.7;
  stepY *= 0.7;

  float mercator = 0.5 - atanh(clamp(n.y, -0.9999, 0.9999)) / (2.0 * PI);
  // Toward the edge of the ball the parts would glitter.
  float flatness = smoothstep(0.08, 0.25, facing);
  vec4 map = vec4(textureGrad(uEarth, uv, stepX, stepY).rgb, textureGrad(uLights, uv, stepX, stepY).r);
  map = sharpen(map, uv, mercator, flatness);
  vec3 clean = map.rgb;
  float sea = smoothstep(0.35, 0.6, (clean.b - clean.r) / max(0.05, clean.b));
  vec3 ground = groundAt(clean, n.y);
  vec4 clouds = cloudsAt(uv, n.y, sea, stepX, stepY);
  // Where the photo shows, it has the real snow in it.
  float photoHere = textureGrad(uPhoto, uv, stepX, stepY).a * uPhotoShare;
  float snow = snowAt(uv, n) * (1.0 - photoHere);
  // Dark forests look out of the snow.
  float forest = (1.0 - smoothstep(0.1, 0.3, lightness(ground))) * (1.0 - sea);
  ground = mix(ground, vec3(0.8, 0.84, 0.88), min(1.0, snow) * (0.9 - 0.35 * forest));

  // The day fades softly into the night. A low sun gives a warm light.
  float day = smoothstep(-0.1, 0.16, height);
  vec3 sunColor = mix(vec3(1.04, 0.87, 0.76), vec3(1.0), smoothstep(0.0, 0.32, height));
  float power = 0.3 + 0.75 * sqrt(clamp(height + 0.04, 0.0, 1.0));
  vec3 lit = ground * power;
  // The sun on the water: a bright middle, and a soft shine around it.
  float shine = max(0.0, dot(n, normalize(uSun + toEye)));
  lit += vec3(1.0, 0.9, 0.74) * sea * (1.0 - snow) * (0.3 * pow(shine, 260.0) + 0.1 * pow(shine, 40.0)) * day;
  // From near the clouds go, so the land shows.
  float cover = clouds.a * thin;
  // The clouds throw a soft shadow away from the sun, longer when it is low.
  vec3 east = normalize(vec3(n.z, 0.0, -n.x) + vec3(1e-5, 0.0, 0.0));
  vec2 toSun = vec2(dot(uSun, east) / (2.0 * max(0.1, length(n.xz))), -dot(uSun, cross(n, east)));
  float shade = cloudsAt(uv + toSun * 0.0011 / max(0.3, height), n.y, sea, stepX * 2.0, stepY * 2.0).a * thin;
  lit *= 1.0 - vec3(0.5, 0.45, 0.36) * shade * (1.0 - cover) * day;
  lit = mix(lit, clouds.rgb * (power + 0.02), cover) * sunColor;

  // The night: the land under the stars, blue and quiet. Snow is the lightest. Ice on the sea has no hard edge to the dark water.
  float glimmer = lightness(ground) * mix(1.0, 0.7, sea);
  vec3 night = vec3(0.1, 0.15, 0.24) * (0.05 + 0.75 * glimmer) + vec3(0.006, 0.011, 0.026);
  night = mix(night, vec3(0.075, 0.1, 0.15) * lightness(clouds.rgb), 0.7 * cover);
  // The cities, each with a soft glow. At the edge of the ball they would run together to a bright line.
  float lamps = 1.3 * map.a + 0.7 * textureGrad(uLights, uv, stepX * 6.0, stepY * 6.0).r;
  lamps *= smoothstep(0.03, -0.13, height) * (1.0 - 0.5 * cover) * smoothstep(0.02, 0.45, facing);
  night += vec3(1.0, 0.7, 0.4) * lamps + vec3(0.35, 0.4, 0.4) * lamps * lamps;

  vec3 c = mix(night, lit, day);
  c += twilightAt(height) * (0.3 + 0.3 * cover + 0.5 * pow(1.0 - facing, 2.0));

  // We look through more and more air toward the edge.
  float rim = pow(1.0 - facing, 2.4);
  vec3 air = mix(vec3(0.74, 0.58, 0.5), vec3(0.42, 0.62, 0.9), smoothstep(-0.02, 0.3, height));
  c = mix(c, air, (0.04 + 0.56 * rim) * day);
  c += vec3(0.05, 0.095, 0.21) * rim * (1.0 - day) * 0.8;
  color = vec4(unband(c), 1.0);
}`;
