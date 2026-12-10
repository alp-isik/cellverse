// The clothes of the walkers (see people.js) for each season and weather: swimwear and sun hats on the
// summer beach on a warm day, T-shirts, shorts and dresses in the other summer scenes and on the beach
// at night or on a cool day, light jackets in spring, jackets and scarves in autumn, raincoats in the
// rain, and coats, knit hats, scarves and mittens in winter. Each person has their own colors for each
// kind.

import { getShownTemperature, getWeatherLook } from "../weather/weather.js";

// The colors of each person, in the order of PEOPLE in people.js. beach is what they wear on the summer
// beach: "trunks", "swimsuit", or "summer" for the summer clothes. summerLegs is what they wear on
// their legs in summer: "shorts", "dress" (a skirt in the shirt's color, with bare legs) or
// "trousers". sunHat is true for a straw hat in summer.
// prettier-ignore
const WARDROBES = [
  { shirt: "#f2efe6", springJacket: "#7a8a5a", autumnJacket: "#6a4a2e", coat: "#3a4a3a", knit: "#b8a888", swimwear: "#2f5a8a", raincoat: "#d8b83a", shorts: "#c8b896", beach: "trunks", summerLegs: "shorts", sunHat: false },
  { shirt: "#4f9a5a", springJacket: "#d8c0a0", autumnJacket: "#8a3a2a", coat: "#5a3a6a", knit: "#e8d8b0", swimwear: "#c8423a", raincoat: "#3a6a8a", shorts: "#2a2a30", beach: "swimsuit", summerLegs: "dress", sunHat: true },
  { shirt: "#3f7fc4", springJacket: "#4a5a6a", autumnJacket: "#5a6a3a", coat: "#8a2f2a", knit: "#3a4a6a", swimwear: "#e8843a", raincoat: "#2f4a3a", shorts: "#5a5a62", beach: "trunks", summerLegs: "shorts", sunHat: false },
  { shirt: "#e8c23a", springJacket: "#5aa0c8", autumnJacket: "#c8642a", coat: "#2f6a8a", knit: "#c8423a", swimwear: "#3f9ac8", raincoat: "#e8c23a", shorts: "#3a4a6a", beach: "trunks", summerLegs: "shorts", sunHat: true },
  { shirt: "#e06a8a", springJacket: "#9ac86a", autumnJacket: "#8a5aa8", coat: "#d8d4c8", knit: "#e06a8a", swimwear: "#f0a0c0", raincoat: "#e04a5a", shorts: "#4a3a5a", beach: "swimsuit", summerLegs: "dress", sunHat: true },
  { shirt: "#e8843a", springJacket: "#3a8a6a", autumnJacket: "#4a5a8a", coat: "#c8423a", knit: "#2f6a8a", swimwear: "#4f9a5a", raincoat: "#3f7fc4", shorts: "#2f3a4a", beach: "trunks", summerLegs: "shorts", sunHat: false },
  { shirt: "#8a6a4e", springJacket: "#7a7a6a", autumnJacket: "#6a5a3a", coat: "#4a3a2a", knit: "#8a2f2a", swimwear: "#2f4a6a", raincoat: "#4a5a4a", shorts: "#c8b896", beach: "summer", summerLegs: "trousers", sunHat: true },
  { shirt: "#a8546a", springJacket: "#c8a8b8", autumnJacket: "#6a3a4a", coat: "#2f4a6a", knit: "#c8c0b0", swimwear: "#2f4a6a", raincoat: "#8a8aa8", shorts: "#3a3036", beach: "summer", summerLegs: "dress", sunHat: true },
];

// The shape of each kind of clothes: what it changes from DEFAULT_SHAPE. sleeveShare and legShare are
// how much of the arm and the leg is covered, from the shoulder and the hip: 1 is long, 0.3 a short
// sleeve or shorts, 0 bare. topKey is the color of the top in WARDROBES. belowHips is how far the top
// reaches below the hips, as a share of the height. hat is "knit", "sun" or null.
const DEFAULT_SHAPE = {
  sleeveShare: 1,
  legShare: 1,
  belowHips: 0,
  hasScarf: false,
  hat: null,
  hasMittens: false,
  isBareTop: false,
  isBarefoot: false,
};
const KINDS = {
  winter: { topKey: "coat", belowHips: 0.12, hasScarf: true, hat: "knit", hasMittens: true },
  mildWinter: { topKey: "coat", belowHips: 0.12, hasScarf: true },
  rain: { topKey: "raincoat", belowHips: 0.1 },
  autumn: { topKey: "autumnJacket", belowHips: 0.08, hasScarf: true },
  spring: { topKey: "springJacket", belowHips: 0.04 },
  summer: { topKey: "shirt", sleeveShare: 0.3 },
  beach: { topKey: "swimwear", sleeveShare: 0, legShare: 0, isBarefoot: true },
};
// How much of the leg shorts and swim trunks cover.
const SHORTS_SHARE = 0.3;
const TRUNKS_SHARE = 0.15;
const STRAW_COLOR = "#d8b878";
// Below this temperature, in degrees C, nobody swims, so the beach walkers keep their summer clothes.
const SWIM_FROM_TEMPERATURE = 20;

// True when the real temperature is too cool for swimwear. While it is not known (no network), the
// summer counts as warm.
function isTooCoolToSwim() {
  const temperature = getShownTemperature();
  if (temperature !== null && temperature < SWIM_FROM_TEMPERATURE) {
    return true;
  }
  return false;
}

// The kind of clothes in a scene, from its season and the weather: "winter" also in snow, "mildWinter"
// in the mild winter park, "rain" in the rain, "beach" on the summer beach on a warm day, and else the
// season. isDark is true at night (see isNight in sky-colors.js): then nobody wears swimwear.
export function getClothesKind(season, sceneName, isDark) {
  const weatherLook = getWeatherLook();
  if (weatherLook.snow > 0) {
    return "winter";
  }
  if (season === "winter" && sceneName === "mildWinter") {
    return "mildWinter";
  }
  if (season === "winter") {
    return "winter";
  }
  if (weatherLook.rain > 0) {
    return "rain";
  }
  if (sceneName === "summer" && !isDark && !isTooCoolToSwim()) {
    return "beach";
  }
  return season;
}

// What a person wears for a kind of clothes (see getClothesKind). Returns the colors (top, legs and,
// for some, a skirt, the knit and the hat) and the shape (see KINDS). The shape stays out of the
// colors, because tintColors only mixes colors. On the beach: swim trunks with a bare top, or a
// swimsuit with bare legs. Those who keep their summer clothes there wear them. isDark is true at
// night: then nobody wears a sun hat.
export function getOutfit(personIndex, person, kind, isDark) {
  const wardrobe = WARDROBES[personIndex];
  let clothesKind = kind;
  if (kind === "beach" && wardrobe.beach === "summer") {
    clothesKind = "summer";
  }

  const shape = { ...DEFAULT_SHAPE, ...KINDS[clothesKind] };
  const colors = { top: wardrobe[shape.topKey], legs: person.trousers, knit: wardrobe.knit };
  if (person.skirt !== null && clothesKind !== "beach") {
    colors.skirt = person.skirt;
  }
  if (clothesKind === "beach") {
    colors.legs = wardrobe.swimwear;
    if (wardrobe.beach === "trunks") {
      shape.isBareTop = true;
      shape.legShare = TRUNKS_SHARE;
    }
  }
  if (clothesKind === "summer" && wardrobe.summerLegs === "shorts") {
    colors.legs = wardrobe.shorts;
    shape.legShare = SHORTS_SHARE;
  }
  if (clothesKind === "summer" && wardrobe.summerLegs === "dress") {
    colors.skirt = wardrobe.shirt;
    shape.legShare = 0;
  }
  const isSunny = clothesKind === "summer" || clothesKind === "beach";
  if (isSunny && wardrobe.sunHat && !isDark) {
    shape.hat = "sun";
    colors.hatBand = wardrobe.knit;
    colors.straw = STRAW_COLOR;
  }
  return { colors, shape };
}
