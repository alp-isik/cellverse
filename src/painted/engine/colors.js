// The color of every number, for an hour, a season and a weather. The painting has noon colors. This file makes the
// depth (far land light and hazy, near land dark), the low sun behind the land, the blue night and the lamps. The
// kind of a color (what the screen does with it) lies in its alpha.

import {
  BIRD,
  CLOUD_TONES,
  COLORS_IN_ALL,
  CYCLE,
  FALLING,
  FAMILY,
  FAMILY_COUNT,
  FIREFLY_PHASES,
  KIND,
  LAYER,
  LAYER_SIZE,
  LIGHT,
  RAMP_TONES,
  SMOKE_TONES,
  TONES,
  WATER_BANDS,
  getNumber,
} from "../lake-engine/numbers.js";
import { getDeckShare } from "./lights.js";
import { clamp, getLightness, mix, pack, scale, step, toHex, toRgb } from "./math.js";
import { isLeafColor } from "../lake-engine/pieces.js";

const LAMP_COLOR = [255, 200, 112];
const WHITE = [255, 255, 255];

// How each part stands in the light. haze: how far away it is, so it takes the color of the sky at the horizon. lift:
// lighter at noon, because of the air before it. dark: darker, because it is close to us. flat: how much of its painted
// light a low sun behind it takes away. warm: how much its lit sides still glow then. rim: how strong its edges catch a
// low light. night: how light it is under the moon.
const LOOKS = {
  mountains: { haze: 0.12, lift: 0, dark: 0, flat: 0.12, warm: 0.95, rim: 0, night: 0.66 },
  shore: { haze: 0.13, lift: 0.17, dark: 0, flat: 0.5, warm: 0.5, rim: 0.7, night: 0.64 },
  ground: { haze: 0, lift: 0, dark: 0.05, flat: 0.25, warm: 0.85, rim: 0, night: 0.47 },
  near: { haze: 0, lift: 0, dark: 0.12, flat: 0.62, warm: 0.3, rim: 1, night: 0.68 },
  things: { haze: 0, lift: 0, dark: 0.05, flat: 0.5, warm: 0.3, rim: 1, night: 0.6 },
  people: { haze: 0, lift: 0, dark: 0, flat: 0.4, warm: 0.35, rim: 1, night: 0.66 },
  front: { haze: 0, lift: 0, dark: 0.7, flat: 0.85, warm: 0.05, rim: 0.75, night: 0.5 },
};
// Snow for each distance (see getSnowNumber): far away, on the far shore, on the ground, on what stands near, in front.
const SNOW_LOOKS = [
  { look: LOOKS.mountains, kind: KIND.mountain },
  { look: LOOKS.shore, kind: KIND.far },
  { look: LOOKS.ground, kind: KIND.ground },
  { look: LOOKS.near, kind: KIND.ground },
  { look: LOOKS.front, kind: KIND.plant },
];
const SNOW_DARK = [118, 146, 196];
const SNOW_MIDDLE = [190, 208, 236];
const SNOW_LIGHT = [250, 252, 255];
// A bare crown far away: too small for its twigs, only their color.
// The civil twilight ends when the sun is so many degrees under the horizon.
const TWILIGHT = 6;
const TWIGS = [112, 98, 96];
const LEAF_COLORS = [
  [255, 208, 62],
  [150, 92, 22],
  [246, 122, 44],
];

// So much light a covered sky takes away when the sun is down.
const DUSK_UNDER_CLOUDS = 0.42;

// The sky of a grey day: all its colors go most of the way to one pale grey, by day lighter than blue.
function makeGrey(colors, cover, sunHeight) {
  if (cover === 0) {
    return colors;
  }
  // The glow of the dusk lies behind the clouds: under them it gets dark earlier.
  const isDusk = (1 - step(sunHeight, -5, 5)) * step(sunHeight, -16, -6);
  const dusk = 1 - DUSK_UNDER_CLOUDS * cover * isDusk;
  const dull = (hex) => {
    const color = toRgb(hex);
    const light = getLightness(color) * 255;
    const air = 0.62 * light + 84 * Math.min(1, light / 110);
    return toHex(scale(mix(color, [air * 0.96, air, air * 1.06 + 4], cover * 0.88), dusk));
  };
  const grey = { ...colors, lightStrength: colors.lightStrength * (1 - Math.min(1, 1.1 * cover)) };
  for (const name of [
    "sun",
    "sunGlow",
    "cloud",
    "cloudLight",
    "cloudShadow",
    "reflection",
    "tint",
  ]) {
    grey[name] = dull(grey[name]);
  }
  grey.bands = colors.bands.map(dull);
  return grey;
}

// What the hour means for the light, for all other files: { night, lowSun, lamp, shadow ... }, and colors as [r, g, b].
export function getHour(sky, cover) {
  const colors = makeGrey(sky.colors, cover, sky.sunHeight);
  const night = colors.starBrightness;
  const bands = colors.bands.map(toRgb);
  const horizon = bands[7];
  const tint = toRgb(colors.tint);
  // 1 when the sun is on the horizon, and 0 from 14 degrees up. After the sun is gone the land keeps its colors until the
  // end of the civil twilight, but there are no sunbeams.
  const { sunHeight } = sky;
  const lowSun = clamp(sunHeight < 0 ? 1 + sunHeight / TWILIGHT : 1 - sunHeight / 14);
  const beams = sky.isSun ? clamp((sky.sunHeight + 1) / 3) * (1 - cover) : 0;
  // The light of the sun on the water goes when the sun does, and the one of the moon comes when it gets dark.
  const share = sky.isSun ? step(sunHeight, -1, 1) : step(-sunHeight, TWILIGHT, 9);
  const lightStrength = colors.lightStrength * share;
  const moon = sky.isSun ? 0 : night * lightStrength;
  const right = clamp(0.5 + ((sky.light?.x ?? 320) - 320) / 220);
  const rim = Math.max(lowSun * beams, 0.42 * moon);
  const isDay = 1 - clamp(colors.tintAmount * 2.5);
  return {
    night,
    cover,
    bands,
    horizon,
    // The far air has the color of the horizon. At a low sun it is violet, or the forest turns brown.
    haze: mix(horizon, bands[3], 0.5 * lowSun),
    tint,
    tintAmount: colors.tintAmount,
    lowSun,
    beams,
    moon,
    sun: toRgb(colors.sun),
    glow: sky.isSun ? mix(toRgb(colors.sunGlow), toRgb(colors.sun), 0.4) : [150, 164, 214],
    // The lamps go on when the sun is about to set, and off after it rises. Heavy clouds make it dark earlier.
    lamp: clamp((3 + 4 * cover - sky.sunHeight) / 5),
    mist: mix(mix(horizon, WHITE, 0.35 * (1 - night)), [66, 78, 122], night * 0.75),
    shadow: Math.max(beams * (0.62 + 0.3 * lowSun), 0.6 * moon),
    rimColor: mix([255, 214, 128], [150, 172, 226], night),
    rimLeft: rim * clamp(1.5 - 1.5 * right),
    rimRight: rim * clamp(1.5 * right),
    water: getWaterColors(bands, tint, colors.tintAmount, night, isDay).map((color) => {
      const light = 255 * getLightness(color);
      return mix(color, [light * 0.84, light * 0.94, light * 1.06], cover * 0.55);
    }),
    shine: mix(
      [187, 223, 248],
      mix(horizon, WHITE, 0.3 - 0.15 * night),
      clamp(colors.tintAmount * 3),
    ),
    // The light of the sun or the moon on the water.
    light: toRgb(colors.reflection),
    lightStrength,
    cloud: {
      shade: toRgb(colors.cloudShadow),
      middle: toRgb(colors.cloud),
      light: toRgb(colors.cloudLight),
    },
    bird: toRgb(colors.bird),
  };
}

// From the far shore to the near one: the app's lake blue, with the sky of the hour mirrored in it.
function getWaterColors(bands, tint, tintAmount, night, isDay) {
  const lake = ["#3f88c8", "#3f88ca", "#428ccc", "#4690d0", "#4b95d4", "#4f9ad8"].map(toRgb);
  return lake.map((color, band) => {
    const mirrored = bands[7 - Math.round(band * 0.9)];
    const now = mix(
      mix(color, tint, clamp(tintAmount * 0.9)),
      mirrored,
      0.12 + 0.46 * (1 - isDay) - 0.2 * night,
    );
    return mix(now, scale(now, 0.62, 0.66, 0.78), night);
  });
}

// Dark tones lean to blue, light ones to yellow, like paint. Tone 0 is for an eye.
function makeRamp(base) {
  return Array.from({ length: RAMP_TONES }, (_, tone) => {
    if (tone === 0) {
      return scale(base, 0.3, 0.24, 0.26);
    }
    const t = tone / (RAMP_TONES - 1);
    if (t < 0.62) {
      return mix(scale(base, 0.4, 0.38, 0.5), base, t / 0.62);
    }
    return mix(base, mix(base, [255, 246, 226], 0.5), (t - 0.62) / 0.38);
  });
}

// The noon color of a painted color in a season. group: { autumn, isGround, isFarTree }, see the view.
function getSeasonColor(group, color, season) {
  const [r, g, b] = color;
  const light = getLightness(color);
  const isGreen = isLeafColor(color);
  // Young leaves and grass are yellow greens. The spruces are blue greens and stay.
  const isYellowGreen = isGreen && g - b > 62;
  let now = color;
  if (season.fresh > 0 && isYellowGreen) {
    now = mix(now, [r * 1.06 + 16, g * 1.03 + 8, b * 0.85], season.fresh * 0.7);
  }
  if (group.autumn && isGreen) {
    const { dark, light: bright, share = 1 } = group.autumn;
    now = mix(now, mix(dark, bright, clamp((light - 0.24) / 0.48)), season.turned * share);
    if (group.isFarTree) {
      now = mix(now, scale(TWIGS, 0.55 + light), season.bare * share);
    }
  }
  if (group.isGround && isGreen && season.dryGrass > 0) {
    now = mix(now, [light * 300 + 12, light * 255 + 8, light * 110], season.dryGrass);
  }
  // The violet flowers are gone in autumn.
  if (group.isGround && b > g * 1.15 && r > g) {
    now = mix(now, [96, 104, 44], step(season.at, 1.2, 1.7));
  }
  return now;
}

function lightUp(day, look, hour, mean) {
  let now = mix(day, [12, 24, 30], look.dark);
  if (look.lift > 0) {
    now = mix(now, scale(hour.horizon, 0.96), look.lift * (1 - hour.lowSun) * (1 - hour.night));
  }
  const lit = clamp((getLightness(day) - 0.3) / 0.45);
  now = mix(now, hour.tint, clamp(hour.tintAmount));
  if (hour.lowSun > 0) {
    // The sun is behind the land: we see the dark side, cool and with less light and shade.
    const share = hour.lowSun * look.flat;
    const flat = mix(now, scale(now, mean / Math.max(0.05, getLightness(day))), share * 0.45);
    now = mix(flat, scale(flat, 0.6, 0.55, 0.88), share);
    const glowing = [now[0] * 1.28 + 40, now[1] * 1.04 + 10, now[2] * 0.72];
    now = mix(now, mix(glowing, hour.sun, 0.16), hour.lowSun * lit * look.warm * (1 - hour.cover));
  }
  if (hour.cover > 0) {
    const light = 255 * getLightness(now);
    now = mix(now, [light * 0.76, light * 0.82, light * 0.9], hour.cover * 0.48);
  }
  if (hour.night > 0) {
    // Under a night sky the land is darker than the sky, and nearly without color: only the moon is left.
    const light = 255 * getLightness(now);
    const blue = [light * 0.62 + 2, light * 0.82 + 4, light * 1.22 + 12];
    now = mix(now, scale(mix(now, blue, 0.5), look.night), hour.night);
  }
  return mix(now, hour.haze, look.haze + (look.haze > 0 ? 0.12 * hour.lowSun : 0));
}

// The colors of the clouds: a list of { at (the color number in its layer), color (packed) }. From their top (zone 0) to
// their lower edge (zone 3). At noon they are lit from above, at sunset from below: the edge is gold, the body goes to the
// violet of the sky. Zone 4 is a thin cloud. The alpha of a cloud is how much it covers the sky.
export function getCloudColors(hour) {
  const { shade, middle, light } = hour.cloud;
  const day = [mix(shade, hour.bands[4], 0.3), shade, mix(shade, middle, 0.65), middle, light];
  const evening = [
    { color: hour.bands[2], share: 0.5 },
    { color: hour.bands[2], share: 0.22 },
    { color: [250, 140, 116], share: 0.42 },
    { color: [255, 206, 126], share: 0.86 },
    { color: [255, 170, 130], share: 0.45 },
  ];
  // A single cloud melts into the deck of a covered sky (see deckOver in shader-sky.js).
  const alone = 1 - 0.94 * step(getDeckShare(hour.cover), 0.1, 0.75);
  return evening.flatMap(({ color, share }, zone) => {
    const amount = share * hour.lowSun * (1 - hour.night) * (1 - 0.8 * hour.cover);
    return day.map((tone, i) => {
      // Rain clouds are heavy: darker than the sky around them.
      const heavy = mix(tone, scale(tone, 0.72, 0.75, 0.8), hour.cover);
      const lit = mix(heavy, color, amount);
      const opacity = (zone === 4 ? 50 + 26 * i : 255) * alone;
      return {
        at: zone * CLOUD_TONES + i + 1,
        color: pack(mix(lit, scale(lit, 0.8), hour.night), opacity),
      };
    });
  });
}

// view.groups: the painted parts of the view, each with a look (see LOOKS). ramps: the colors of cloth, skin and fur.
export function makeColors({ groups, palettes, ramps, critters }) {
  // One color for each number, as the texture of the screen reads it.
  const table = new Uint32Array(COLORS_IN_ALL * 16);
  const people = ramps.flatMap((color, i) =>
    makeRamp(toRgb(color)).map((tone, t) => ({ at: i * RAMP_TONES + t, color: tone })),
  );

  // Puts one color and all its families: in the water, in lamp light, in shadow and on lit edges.
  function putAll(number, day, look, kind, hour, mean) {
    const now = lightUp(day, look, hour, mean);
    const put = (family, color) => (table[number + COLORS_IN_ALL * family] = pack(color, kind));
    put(FAMILY.plain, now);
    if (look.haze > 0) {
      for (let level = 0; level < 3; level++) {
        put(FAMILY.reflection + level, mix(now, hour.water[level * 2], 0.3 + 0.19 * level));
      }
    }
    // Lamp light brings the day color back, in the color of the lamp.
    const light = 255 * getLightness(day);
    const lit = scale(mix(day, [light, light, light], 0.4), 1.18, 0.8, 0.44).map(
      (value, i) => value + [46, 24, 6][i],
    );
    put(FAMILY.glow, mix(now, lit, 0.86));
    put(FAMILY.shadow, mix(now, scale(now, 0.5, 0.56, 0.72), hour.shadow));
    put(FAMILY.contact, mix(now, scale(now, 0.48, 0.52, 0.64), 0.8));
    const rim = mix(scale(now, 1.35), hour.rimColor, 0.72);
    put(FAMILY.rimLeft, mix(now, rim, hour.rimLeft * look.rim));
    put(FAMILY.rimRight, mix(now, rim, hour.rimRight * look.rim));
  }

  function setColors(hour, season) {
    for (const group of groups) {
      palettes[group.palette ?? group.name].forEach((color, i) => {
        const kind = group.leafKind && isLeafColor(color) ? group.leafKind : group.kind;
        putAll(
          getNumber(group.layer, i + 1),
          getSeasonColor(group, color, season),
          LOOKS[group.look],
          kind,
          hour,
          0.36,
        );
      });
    }
    for (const { at, color } of people) {
      putAll(getNumber(LAYER.people, at), color, LOOKS.people, KIND.front, hour, 0.4);
    }
    critters.forEach((color, i) =>
      putAll(getNumber(LAYER.critters, i + 1), color, LOOKS.people, KIND.front, hour, 0.4),
    );
    SNOW_LOOKS.forEach(({ look, kind }, distance) => {
      const onSnow = {
        ...look,
        dark: look.dark * 0.6,
        flat: look.flat * 0.6,
        night: look.night * 1.15,
      };
      for (let tone = 0; tone < 8; tone++) {
        const t = tone / 7;
        const color =
          t < 0.5 ? mix(SNOW_DARK, SNOW_MIDDLE, t * 2) : mix(SNOW_MIDDLE, SNOW_LIGHT, t * 2 - 1);
        putAll(getNumber(LAYER.snow, distance * 8 + tone), color, onSnow, kind, hour, 0.78);
      }
    });
    setIce(hour);
    setClouds(hour);
    setSmallThings(hour);
    setLights(hour);
  }

  // Ice mirrors a bit of the sky. 4 bands from far to near, 8 tones: bare ice, then the snow on it.
  function setIce(hour) {
    const bare = [
      [104, 142, 180],
      [126, 163, 198],
      [148, 182, 212],
      [206, 226, 242],
    ];
    const snow = [
      [198, 214, 238],
      [218, 230, 246],
      [236, 243, 252],
      [250, 252, 255],
    ];
    for (let band = 0; band < 4; band++) {
      const look = { ...LOOKS.ground, haze: 0.14 - band * 0.035, flat: 0.3, night: 0.56 };
      [...bare, ...snow].forEach((color, tone) => {
        const mirrored = tone < 4 ? mix(color, hour.bands[6 - band], 0.3) : color;
        putAll(getNumber(LAYER.ice, band * 8 + tone), mirrored, look, KIND.ice, hour, 0.7);
      });
    }
  }

  function setClouds(hour) {
    for (const { at, color } of getCloudColors(hour)) {
      table[getNumber(LAYER.clouds, at)] = color;
    }
  }

  // Birds, smoke and what falls. A bird against the sky is dark when the sun is behind it.
  function setSmallThings(hour) {
    const birds = {
      body: [250, 250, 250],
      wing: [176, 184, 198],
      tip: [48, 48, 58],
      bill: [226, 172, 44],
      dark: [52, 48, 58],
      brown: [116, 88, 66],
    };
    for (const [name, color] of Object.entries(birds)) {
      const dark = mix(color, hour.bird, clamp(hour.lowSun * 0.85 + hour.night * 0.9));
      table[getNumber(LAYER.birds, BIRD[name])] = pack(
        mix(dark, hour.tint, hour.tintAmount * 0.5),
        KIND.front,
      );
    }
    const smoke = mix(mix(hour.horizon, WHITE, 0.55), scale(hour.horizon, 1.1), hour.night * 0.8);
    for (let tone = 0; tone < SMOKE_TONES; tone++) {
      table[getNumber(LAYER.smoke, tone)] = pack(smoke, KIND.smoke);
    }
    const put = (at, color) => {
      const lit = lightUp(color, LOOKS.people, hour, 0.6);
      table[getNumber(LAYER.falling, at)] = pack(lit, KIND.front);
      table[getNumber(LAYER.falling, at, FAMILY.glow)] = pack(
        mix(lit, LAMP_COLOR, 0.5),
        KIND.front,
      );
    };
    LEAF_COLORS.forEach((color, i) => put(FALLING.leaves + i, color));
    put(FALLING.crumb, [236, 214, 168]);
    put(FALLING.drop, [232, 244, 255]);
    put(FALLING.fish, [196, 206, 214]);
    put(FALLING.fishDark, [70, 88, 104]);
  }

  function setLights(hour) {
    const put = (light, dark, lit) => {
      const color = mix(mix(dark, hour.tint, hour.tintAmount), lit, hour.lamp);
      for (let family = 0; family < FAMILY_COUNT; family++) {
        table[getNumber(LAYER.lights, light, family)] = pack(color, KIND.light);
      }
      return color;
    };
    const window = put(LIGHT.window, [44, 40, 48], LAMP_COLOR);
    put(LIGHT.lantern, [214, 208, 186], [255, 236, 178]);
    put(LIGHT.lamp, [226, 218, 190], [255, 238, 186]);
    // The eyes of an owl catch any light.
    const eye = pack(mix([150, 110, 40], [255, 190, 70], hour.night), KIND.light);
    for (let family = 0; family < FAMILY_COUNT; family++) {
      table[getNumber(LAYER.lights, LIGHT.eye, family)] = eye;
    }
    // The far window keeps the kind of the far land. In the water it is a bit of its light.
    table[getNumber(LAYER.lights, LIGHT.window)] = pack(window, KIND.light);
    for (let level = 0; level < 3; level++) {
      const color = mix(window, hour.water[level * 2], 0.4 + 0.2 * level);
      table[getNumber(LAYER.lights, LIGHT.window, FAMILY.reflection + level)] = pack(
        color,
        KIND.light,
      );
    }
  }

  // What moves by color alone: the ripples (each of the 16 steps gets light in turn), and the fireflies that blink.
  function cycle(hour, time) {
    for (let phase = 0; phase < CYCLE; phase++) {
      const wave = 0.5 + 0.5 * Math.cos((phase / CYCLE - time / 5.5) * 2 * Math.PI);
      const glint = wave * wave;
      for (let band = 0; band < WATER_BANDS; band++) {
        const color = hour.water[band];
        const at = getNumber(LAYER.water, band * TONES * CYCLE + phase);
        const put = (tone, value) => (table[at + tone * CYCLE] = pack(value, KIND.water));
        const shade = scale(color, 0.86);
        put(0, mix(color, shade, 0.5 + 0.5 * wave));
        put(1, mix(color, shade, 0.3 * wave));
        put(2, mix(color, hour.shine, 0.05 * wave));
        put(3, mix(color, hour.shine, 0.1 + 0.16 * wave));
        put(4, mix(color, hour.shine, 0.16 + 0.34 * glint));
        put(5, mix(color, hour.shine, 0.22 + 0.66 * glint));
      }
    }
    for (let phase = 0; phase < FIREFLY_PHASES; phase++) {
      const blink = Math.max(0, Math.sin(time * 1.3 + phase * 1.9)) ** 3 * hour.night;
      table[getNumber(LAYER.lights, LIGHT.firefly + phase)] = pack(
        mix([20, 34, 38], [214, 255, 120], blink),
        KIND.light,
      );
    }
  }

  // The rows of 256 colors that cycle() writes, for the screen: { from, to }.
  const cycled = {
    from: (LAYER.lights * LAYER_SIZE) >> 8,
    to: (getNumber(LAYER.water, WATER_BANDS * TONES * CYCLE) >> 8) + 1,
  };
  return { table, setColors, cycle, cycled };
}
