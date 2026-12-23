// The sea from high above, like in a fjord: small waves that get finer with the distance, gusts, the glitter of the sun,
// foam that breathes at the foot of the rocks, and the wake of a boat. In the mask, a pixel of water says how far the
// shore is (red) and where the painter put foam (green).

export const BOATS = 3;

export const SEA = `
// A boat: across, away, where it goes to (an angle, 0 is away from us), and how strong its wake is.
uniform vec4 uBoats[${BOATS}];
// How long the wake of each boat is by now, in bottoms.
uniform vec3 uTrails;

vec3 wakeAt(vec3 c, vec3 foamColor, vec2 place) {
  for (int i = 0; i < ${BOATS}; i++) {
    vec4 boat = uBoats[i];
    if (boat.w <= 0.0) continue;
    vec2 way = vec2(sin(boat.z), cos(boat.z));
    vec2 from = place - boat.xy;
    float behind = -dot(from, way);
    float long_ = uTrails[i];
    if (behind < -0.03 || behind > long_) continue;
    float side = abs(dot(from, vec2(way.y, -way.x)) + 0.012 * sin(behind * 9.0));
    float fade = 1.0 - behind / long_;
    float rough = noise(vec2(behind * 46.0 + uTime * 0.7, side * 90.0 + float(i) * 9.0));
    float fine = noise(vec2(behind * 120.0, side * 210.0 - uTime * 0.5));
    // The 2 arms of the bow wave, and the churned water behind the screw.
    float arm = 1.0 - smoothstep(0.0, 0.012 + behind * 0.02, abs(side - 0.018 - max(0.0, behind) * 0.2));
    float churn = 1.0 - smoothstep(0.018, 0.034 + behind * 0.03, side);
    float white = arm * step(0.45 - 0.2 * fade, rough) * fade * fade + churn * step(0.36 + 0.42 * (1.0 - fade), 0.55 * rough + 0.45 * fine) * pow(fade, 1.5);
    if (behind < 0.0) white *= 0.6;
    c = mix(c, c * 1.12 + 0.02, churn * fade * 0.7 * boat.w);
    c = mix(c, foamColor, clamp(white, 0.0, 1.0) * 0.85 * boat.w);
  }
  return c;
}

vec3 waterAt(ivec2 p, vec2 u, vec3 day, vec4 more, float mean) {
  float away = floorAway(u.y);
  vec2 place = floorPlace(u.x, away);
  float near = clamp(1.0 / away, 0.0, 1.0);
  vec3 c = lightUp(day, mean, 0.0, 1.0);
  // Flat water far away is a mirror of the sky. Right under us we look into it.
  float grazing = 1.0 - smoothstep(0.0, 0.5, near);
  vec3 sky = mix(uBands[7], uBands[4], smoothstep(0.0, 0.6, near));
  float isDay = 1.0 - clamp(uTintAmount * 2.5, 0.0, 1.0);
  float gust = windAt(u.x);

  // Waves in 2 sizes. Each one fades where it gets smaller than a pixel.
  vec2 drift = vec2(-uWindSide * uTime * 0.016, -uTime * 0.02);
  float big = noise((place + drift) * vec2(22.0, 34.0)) - 0.5;
  float small = noise((place - drift * 1.7) * vec2(70.0, 120.0) + big * 2.0) - 0.5;
  float ripple = big * smoothstep(0.05, 0.3, near) + small * smoothstep(0.2, 0.6, near) * 0.9;
  // In the evening each small wave shows either the sky or the deep water, and not a mix of both.
  float mirror = smoothstep(0.25, 0.62, 0.05 + 0.62 * grazing * grazing + ripple * 0.55 + 0.1 * small);
  c = mix(c, sky, mirror * 0.86 * (1.0 - isDay) + 0.1 * uCover * grazing);
  // When the sun is low, the far water is a mirror of the glowing sky: of its edge far out, and of the sky above it closer to us.
  vec3 glow = near < 0.1 ? mix(uBands[7], uBands[6], near * 10.0) : mix(uBands[6], uBands[5], min(1.0, near * 5.0 - 0.5));
  c = mix(c, glow, 0.94 * uLowSun * (1.0 - uCover) * (1.0 - smoothstep(0.02, 0.36, near)));
  c *= 1.0 + ripple * (0.13 + 0.22 * gust);
  // A long swell comes in from the open sea: broad soft backs that bend on their way.
  float bend = noise(place * vec2(0.9, 0.7) + vec2(3.0, uTime * 0.012)) * 7.0 + noise(place * vec2(2.6, 1.9) - uTime * 0.02) * 1.6;
  float back = sin(place.y * 19.0 + place.x * 5.0 + bend + uTime * 0.85);
  c *= 1.0 + (0.045 + 0.04 * gust) * back * smoothstep(0.12, 0.34, near) * (0.4 + 0.6 * noise(place * 1.7 + 11.0));
  // Gusts fall down from the walls and run over the water as dark, rough patches with torn edges.
  vec2 run_ = vec2(uWindSide * place.x * 1.5 - uTime * 0.075, place.y * 1.9 + uTime * 0.028);
  float torn = noise(run_ * 1.0 + 0.35 * noise(run_ * 4.0 + uTime * 0.2)) * 0.66 + noise(run_ * vec2(5.0, 6.5) + vec2(-uTime * 0.13, 0.0)) * 0.34;
  // Close to the horizon a gust is thinner than a pixel.
  float patch_ = smoothstep(0.1, 0.3, near) * smoothstep(0.46, 0.68, torn) * min(1.0, 0.25 + uWind[10] * 1.3);
  float cat = noise(vec2(uWindSide * place.x * 95.0 - uTime * 2.1, place.y * 60.0 + uTime * 0.7));
  c *= 1.0 - patch_ * (0.13 + 0.12 * (cat - 0.5) * smoothstep(0.15, 0.5, near));

  // The glitter lies around the spot where the water mirrors the sun or the moon.
  float middle = 2.0 * uLevel - uDisc.y;
  vec2 off = vec2(u.x - uDisc.x, max(0.0, abs(u.y - middle) - 14.0) * 0.8);
  float wide = 16.0 + 46.0 * near + 30.0 * (1.0 - uLowSun);
  float zone = exp(-(off.x * off.x) / (wide * wide)) * exp(-off.y / (60.0 + 90.0 * uLowSun));
  // The sparks are small far away. Their size changes in steps, or they would lie in slanted lines.
  float shrink = exp2(floor(log2(away) * 1.5 + 0.5) / 1.5);
  vec2 g = inGrain(u);
  float spark = noise(vec2(g.x * 0.3 * shrink, g.y * 0.8 * shrink + uTime * 0.5) + vec2(noise(g * 0.11 + uTime * 0.3) * 3.0, 0.0));
  float glint = smoothstep(0.78 - 0.34 * zone, 0.92 - 0.3 * zone, spark) * zone;
  c = mix(c, uPathColor, clamp(glint * (0.5 + 0.7 * uLowSun + 0.4 * uNight), 0.0, 0.92) * min(1.0, uPower * 1.2));

  // Foam breathes at the shore: a wave runs up, and leaves lace behind.
  vec3 foamColor = lightUp(vec3(0.93, 0.97, 0.98), 0.8, 0.0, 1.0);
  float shore = more.r * 42.0 * away;
  float along = noise(place * vec2(5.0, 5.0)) * 9.0;
  float beat = uTime * 0.8 + along;
  float run = 0.5 + 0.5 * sin(beat);
  // Some rocks lie in the swell, others in the lee: there is nearly no foam.
  float open = smoothstep(0.3, 0.72, noise(place * vec2(2.3, 1.7) + 21.0) + 0.25 * gust);
  float reach = (1.2 + (2.0 + 4.6 * run) * open) * (0.75 + 0.7 * gust);
  vec2 lacePlace = place * vec2(75.0, 105.0) + vec2(sin(beat) * 0.35, cos(beat) * 0.2);
  float lace = noise(lacePlace) * 0.6 + noise(lacePlace * 2.3 + 7.0) * 0.4;
  float front = 1.0 - smoothstep(reach * 0.4, reach, shore);
  float white = smoothstep(0.62 - 0.44 * front, 0.76 - 0.4 * front, lace) * step(0.01, front);
  // A second, thin line of an old wave farther out.
  float old = abs(shore - 9.0 - 7.0 * fract(beat / 6.2832)) ;
  white = max(white, (1.0 - smoothstep(0.4, 1.3, old)) * step(0.54, lace) * 0.5 * open * (1.0 - fract(beat / 6.2832)));
  // The foam of the painter comes and goes with the same beat.
  white = max(white, more.g * smoothstep(0.62 - 0.3 * run, 0.72 - 0.3 * run, lace * 0.5 + more.g * 0.5));
  if (uRain > 0.0) c = mix(c, foamColor, step(1.0 - 0.02 * uRain, random(ivec2(u * mix(2.0, 1.0, floor(near * 5.0) / 5.0)) + ivec2(int(uTime * 9.0) * 17))) * 0.35);
  c = wakeAt(c, foamColor, place);
  c = mix(c, foamColor, clamp(white, 0.0, 1.0) * 0.92);
  return beamLight(c, day + 0.05, place);
}
`;
