// The calm water of a harbour, and the stones of its quay. Both are mirrors: the water always, the stones when they are
// wet. In the mask, each pixel of them says how far it is under the foot of the thing that mirrors in it (red). A river in
// a city has the same stones and mirrors (river.js).

// The mask counts up to this many units.
export const MIRROR_UNITS = 150;
// The street lamps, whose light lies on the wet stones, and the small lights along the far shore.
const POSTS = 3;
const SHORE_LIGHTS = 9;

export const WET_STONES = `
// How wet the stones are: 0 is dry, 1 is in the rain.
uniform float uWet;
// Of each street lamp: the column of its light, the row of its foot, and how strong it is on the ground.
uniform vec3 uPosts[${POSTS}];
uniform vec3 uPostColor;
// The painted color of the water.
uniform vec3 uShallow;
// How much of the sky in the mirror the fog hides, from 0 to 1.
uniform float uFogMirror;
// How calm the water is: 0 has short waves, 1 is the inner end of a fjord, with small slow ripples and a clear mirror.
uniform float uCalm;

// The mask at a place, and its pixel. A thin rope would be a dotted line in the water: what lies right of it shows there.
vec4 maskPastRope(vec2 q, out ivec2 at) {
  at = onArt(ivec2(q * uScale));
  vec4 mask = maskAt(at);
  if (int(mask.r * 255.0 + 0.5) != BARK) return mask;
  at = onArt(ivec2((q + vec2(9.0, 0.0)) * uScale));
  return maskAt(at);
}

// What a level mirror shows at a place, when the foot of the thing over it is this far up. push: how far the picture is
// moved by waves or by rough stone. footAway: how far away that foot is. level: the row of the horizon of the mirror.
vec3 mirroredAt(ivec2 p, vec2 u, float under, vec2 push, float footAway, float level) {
  vec2 q = vec2(u.x + push.x, max(0.0, u.y - 2.0 * under + push.y));
  ivec2 at;
  vec4 mask = maskPastRope(q, at);
  // Next to the thing and over it, the mirror shows what is far behind: that turns over at the horizon.
  float foot = depthOf(footAway);
  // In calm water it is seen when a mirror shows other water in place of what is behind it.
  if (mask.g > foot + (uCalm > 0.0 ? 0.03 : 0.05) || uCalm > 0.0 && isFluid(int(mask.r * 255.0 + 0.5))) {
    q.y = max(0.0, 2.0 * level - u.y + push.y);
    mask = maskPastRope(q, at);
  }
  int kind = int(mask.r * 255.0 + 0.5);
  vec4 more = texelFetch(uMore, at, 0);
  // Fallen leaves are gone in the mirror too.
  bool isBare = uHasBare && uFallen > more.g;
  if (kind == CROWN) kind = isBare ? SKY : LEAF;
  if (kind == TWIG) kind = isBare ? LEAF : SKY;
  if (kind == SKY) {
    vec3 c = skyBand(q, p);
    c = mix(c, uGlow, shineAt(q));
    vec2 off = (q - uDisc.xy) / vec2(uDisc.z, uDisc.z * 1.4);
    c = mix(c, uMist, uFog * uFogMirror);
    return mix(c, uIsSun ? uSun : uPathColor, (1.0 - smoothstep(0.8, 1.2, length(off))) * (1.0 - uCover) * (uIsSun ? 1.0 : 0.6));
  }
  // White water that falls mirrors like a thing.
  if (isFluid(kind) && kind != STREAM) return lightUp(uShallow, 0.3, 0.0, 1.0);
  // One way out for all things: each more call of airOver costs seconds at the start of the view on Windows.
  vec3 day = (kind == LEAF || kind == WINDOW) && isBare ? texelFetch(uBare, at, 0).rgb : texelFetch(uPainting, at, 0).rgb;
  if (kind == LEAF && !isBare) day = inSeason(day, kind, 0.4, q, mask.g);
  if (kind != WINDOW && uSnowed > mask.b * 1.2) day = SNOW_LIGHT * 0.9;
  vec3 c = lightUp(day, 0.42, 0.0, mask.g);
  if (kind == WINDOW && !hasSorts()) c = mix(c, vec3(1.0, 0.78, 0.4), uLamp * step(more.g, uLitWindows));
  else if (kind == WINDOW || kind == BUILT && uFloodLight > 0.0) c = lightsOf(c, day, 0.4, kind, more);
  else c = lampLight(c, day, q);
  // Fog hides a thing in the mirror too.
  return airOver(c, mask.g, q);
}

// A place that mirrors: its own color, how much of the mirror shows there, and what mirroredAt needs to know. waves: what its
// surface needs again when the mirror lies on it.
struct Mirror {
  vec3 color;
  float share, under, away, level;
  vec2 push;
  vec4 waves;
};

// The light of a lamp in a mirror: a long streak toward us, broken in rows.
float streakAt(vec2 u, float x, float foot, float wide, float rows) {
  float down = u.y - foot;
  if (down < 0.0) return 0.0;
  float half_ = wide * (0.6 + down * 0.02);
  float side = (u.x - x + 0.9 * (noise(vec2(u.y * rows, uTime * 0.8)) - 0.5) * half_) / half_;
  float broken = smoothstep(0.25, 0.7, noise(vec2(u.x * 0.05 + x, u.y * rows - uTime * 0.25)));
  return exp(-side * side * 1.6) * broken * smoothstep(0.0, 5.0, down);
}

// What wet stone shows. Its rough face smears all that stands over it into long soft streaks, so there is no outline in it: a
// dark wall, a light sky and a lit window melt into each other.
vec3 smearedAt(ivec2 p, vec2 u, float under) {
  vec3 things = vec3(0.0), lights = vec3(0.0);
  float sky = 0.0;
  // Each stone lies a bit to its own side.
  vec2 lean = vec2(noise(u * vec2(0.33, 0.8)), noise(u * vec2(0.42, 0.7) + 17.0)) - 0.5;
  for (int i = 0; i < 6; i++) {
    float side = (float(i % 3) - 1.0 + lean.x) * (1.5 + 0.05 * under);
    float up = under * (0.3 + 0.36 * float(i)) * (1.0 + 0.5 * lean.y) + 1.0;
    ivec2 at = onArt(ivec2(vec2(u.x + side, max(0.0, u.y - under - up)) * uScale));
    int kind = materialAt(at);
    vec4 more = texelFetch(uMore, at, 0);
    bool isBare = uHasBare && uFallen > more.g;
    if (kind == SKY || kind == CROWN && isBare || kind == TWIG && !isBare) {
      sky += 1.0;
      continue;
    }
    vec3 day = texelFetch(uPainting, at, 0).rgb;
    things += day;
    if (uLamp > 0.0) lights += lightsOf(vec3(0.0), day, 0.4, kind, more);
  }
  vec3 high = mix(skyBand(vec2(u.x, max(0.0, u.y - 2.0 * under)), p), uMist, uFog * uFogMirror);
  return (lightUp(things / 6.0, 0.42, 0.0, 0.5) + lights / 6.0 + high * sky / 6.0);
}

// The stones. The light of the lamps on them is in waves: it comes on top.
Mirror stonesAt(ivec2 p, vec2 u, ivec2 at, vec3 day, vec4 more, float mean) {
  float away = floorAway(u.y);
  float own = lightness(day);
  float late = texelFetch(uMask, at, 0).b * 1.2;
  bool isSnow = uSnowed > late + 0.07 * (random(at) - 0.5);
  if (isSnow) {
    day = snowColor(own, mean, 0.0);
    mean = 0.74;
  }
  float wet = isSnow ? 0.0 : uWet;
  // Only a few low places hold a small puddle. Far away they are too flat to see.
  vec2 place = floorPlace(u.x, away);
  float low = noise(place * vec2(4.2, 5.4) + 3.0) * 0.66 + noise(place * vec2(11.0, 15.0)) * 0.34;
  float puddle = smoothstep(0.86 - 0.17 * wet, 0.89 - 0.17 * wet, low) * smoothstep(0.2, 0.6, wet) * (1.0 - smoothstep(4.0, 8.0, away));
  // Water runs off between planks (green of uMore says where they are), so only a wet film is on them.
  if (uCalm > 0.0) puddle *= 1.0 - 0.85 * more.g;
  // Wet stone is darker.
  vec3 c = lightUp(day * (1.0 - 0.5 * wet), mean, 0.0, depthOf(away));
  c = lampLight(c, day, u);
  float under = more.r * ${MIRROR_UNITS}.0;
  vec3 shine = vec3(0.0);
  if (wet > 0.0) {
    // The upper side of each stone shines, its joints stay dull. The flatter we look at it, the more it shines.
    float top = clamp(own / max(0.06, mean) - 0.5, 0.0, 1.0);
    float broken = noise(u * vec2(0.4, 1.1)) * 0.6 + noise(u * vec2(0.9, 2.3) + 5.0) * 0.4;
    float film = wet * mix(0.3, 0.62, smoothstep(0.8, 6.0, away)) * (0.3 + 0.7 * top) * smoothstep(0.1, 0.8, broken);
    c = mix(c, smearedAt(p, u, under), min(0.7, film));
    if (uLamp > 0.0) {
      float light = 0.0;
      for (int i = 0; i < ${POSTS}; i++) {
        float down = u.y - uPosts[i].y;
        if (down < 0.0) continue;
        float side = (u.x - uPosts[i].x) / (4.6 * (0.7 + 0.016 * down));
        light += exp(-side * side) * smoothstep(0.0, 6.0, down) * exp(-down / 80.0) * uPosts[i].z;
      }
      shine = uPostColor * light * uLamp * wet * (0.12 + 0.88 * max(top * smoothstep(0.2, 0.75, broken), puddle)) * 0.95;
    }
  }
  float mirror = puddle * mix(0.42, 0.66, smoothstep(1.0, 4.0, away));
  // In fog a puddle shines evenly: no outline of a house lies on it.
  if (uCalm > 0.0) mirror *= 1.0 - 0.8 * uFog;
  // Drops keep the water of a puddle in motion.
  vec2 push = vec2(noise(vec2(u.x * 0.3, u.y * 0.9)) - 0.5, noise(vec2(u.x * 0.21 + 9.0, u.y * 0.6)) - 0.5) * vec2(0.6, 1.3);
  if (uRain > 0.0) push += uRain * 3.0 * (noise(vec2(u.x * 0.5, u.y - uTime * 6.0)) - 0.5);
  return Mirror(c, mirror, under, floorAway(u.y - under), uLevel, push, vec4(shine, 0.0));
}

// What the mirror shows. All that mirrors calls it at one spot of the program (see mirroredAt).
vec3 seenIn(Mirror it, ivec2 p, vec2 u) { return mirroredAt(p, u, it.under, it.push, it.away, it.level); }

`;

export const HARBOUR = `${WET_STONES}
// The columns of the lights on the far shore, and the row where they stand.
uniform float uShoreLights[${SHORE_LIGHTS}];
uniform float uShoreRow;

Mirror basinAt(vec2 u, vec3 day, vec4 more, float mean) {
  float away = floorAway(u.y);
  vec2 place = floorPlace(u.x, away);
  float near = clamp(1.0 / away, 0.0, 1.0);
  float gust = windAt(u.x);
  float under = more.r * ${MIRROR_UNITS}.0;
  // Small waves lie in long flat rows, wider and slower near us. Each row pushes the mirror picture to its own side.
  float rows = mix(1.5, 0.34, smoothstep(0.0, 0.7, near));
  float wave = noise(vec2(downwind(u.x) * mix(0.09, 0.022, near) - uTime * 0.12, u.y * rows - uTime * 0.5));
  float fine = noise(vec2(downwind(u.x) * mix(0.2, 0.06, near) - uTime * 0.2, u.y * rows * 2.3 + uTime * 0.4));
  float ripple = wave * 0.65 + fine * 0.35 - 0.5;
  vec2 push = vec2(ripple * (4.0 + under * 0.32), (fine - 0.5) * (1.0 + under * 0.12)) * (0.6 + 0.7 * gust);
  // Under the painter's light strokes lies one color.
  vec3 deep = mix(day, uShallow, 0.55);
  vec3 c = lightUp(deep * (1.0 + 0.5 * ripple), mean, 0.0, depthOf(away));
  // Far away flat water is all mirror. Near us we look into it, and only some waves show the picture.
  float grazing = mix(0.72, 0.42, smoothstep(0.05, 0.8, near));
  float shows = smoothstep(-0.32, 0.12, ripple);
  float share = grazing * (0.35 + 0.65 * shows) * (1.0 - 0.45 * uRain);
  return Mirror(c, share, under, floorAway(u.y - under), uLevel, push, vec4(ripple, gust, near, 0.0));
}

// The light on the water, over the mirror.
vec3 lightOnBasin(vec3 c, vec2 u, Mirror it) {
  float ripple = it.waves.x, gust = it.waves.y, near = it.waves.z;
  // The light side of the small waves.
  c = mix(c, uBands[6], 0.34 * smoothstep(0.17, 0.26, ripple) * (0.4 + 0.6 * gust));
  if (uLamp > 0.0) {
    float light = 0.0;
    for (int i = 0; i < ${SHORE_LIGHTS}; i++) light += streakAt(u, uShoreLights[i], uShoreRow, 2.4, 1.1) * exp(-(u.y - uShoreRow) / 24.0);
    // The shore lights stand behind the ship: its side of the water does not have them.
    c += vec3(1.0, 0.72, 0.36) * light * uLamp * step(u.y - it.under, uShoreRow + 1.5) * 0.9;
  }
  if (uRain > 0.0) c = mix(c, uBands[5], step(1.0 - 0.014 * uRain, random(ivec2(u * mix(2.0, 1.0, floor(near * 5.0) / 5.0)) + ivec2(int(uTime * 9.0) * 17))) * 0.5);
  return c;
}

vec3 waterAt(ivec2 p, vec2 u, vec3 day, vec4 more, float mean) {
  ivec2 at = onArt(ivec2(u * uScale));
  bool isStone = materialAt(at) == COBBLES;
  Mirror it;
  if (isStone) it = stonesAt(p, u, at, day, more, mean); else it = basinAt(u, day, more, mean);
  vec3 c = mix(it.color, seenIn(it, p, u), it.share);
  return isStone ? c + it.waves.rgb : lightOnBasin(c, u, it);
}
`;
