// Color tools: mixing colors and tinting whole color sets.

// Mixes two "#rrggbb" colors. amount 0 gives the first color, 1 gives the second.
export function mixColors(color, otherColor, amount) {
  let mixed = "#";
  // Red, green and blue take 2 characters each, at positions 1, 3 and 5.
  for (let start = 1; start < 7; start += 2) {
    const value = parseInt(color.slice(start, start + 2), 16);
    const otherValue = parseInt(otherColor.slice(start, start + 2), 16);
    const mixedValue = Math.round(value + (otherValue - value) * amount);
    mixed += mixedValue.toString(16).padStart(2, "0");
  }
  return mixed;
}

// The snow on the mountains catches the moonlight, so the tint darkens these colors less than the rest.
// Without it, the shaded snow at night was almost as dark as the rock. A cache gives the snow this
// share with drawWithTintShare (see mountains.js).
const MOONLIT_COLOR_NAMES = ["mountainSnow", "farMountainSnow", "mountainSnowShade"];
export const MOONLIT_TINT_SHARE = 0.7;

// Returns a copy of a color set, with every color mixed toward the tint color.
// This makes the ground dark at night and warm at dusk. A value that is not a color, like frostShare
// (see frost.js) or isStrongWind, stays as it is.
export function tintColors(colors, tintColor, amount) {
  const tinted = {};
  for (const name of Object.keys(colors)) {
    const value = colors[name];
    if (typeof value === "number" || typeof value === "boolean") {
      tinted[name] = value;
      continue;
    }
    let colorAmount = amount;
    if (MOONLIT_COLOR_NAMES.includes(name)) {
      colorAmount = amount * MOONLIT_TINT_SHARE;
    }
    if (Array.isArray(value)) {
      tinted[name] = value.map((color) => mixColors(color, tintColor, colorAmount));
    } else {
      tinted[name] = mixColors(value, tintColor, colorAmount);
    }
  }
  return tinted;
}

// A copy of a color set with the named colors mixed toward another color, for example the ground under
// settled snow. A named value can be one color or a list.
export function mixNamedColors(colors, names, otherColor, amount) {
  const mixed = { ...colors };
  for (const name of names) {
    const value = colors[name];
    if (Array.isArray(value)) {
      mixed[name] = value.map((color) => mixColors(color, otherColor, amount));
    } else {
      mixed[name] = mixColors(value, otherColor, amount);
    }
  }
  return mixed;
}

// What the day colors of a part say about the sky: no tint, and no night.
const DAY_SKY = { skyTint: "#ffffff", skyTintAmount: 0, nightShare: 0 };

// The colors a scene part is drawn in now: dayColors tinted toward skyTint, for dawn, dusk or night.
// They also hold the tint, its amount and how dark it is (nightShare, 0 by day and 1 at night), for
// a part with its own colors, like a farm. And they hold the day colors, so a cache can draw the part
// in day colors and lay the tint over the copy (see getCachedCanvas in canvas.js).
export function makeShownColors(dayColors, skyTint, skyTintAmount, nightShare) {
  const shown = tintColors(dayColors, skyTint, skyTintAmount);
  shown.skyTint = skyTint;
  shown.skyTintAmount = skyTintAmount;
  shown.nightShare = nightShare;
  shown.dayColors = { ...dayColors, ...DAY_SKY };
  return shown;
}

// Makes a color set from another one with makeColors, like the colors of one pine from the winter
// colors. When colors are shown colors (see makeShownColors), the new set is made from their day
// colors and tinted the same way, so a cache can still draw it in day colors.
export function deriveColors(colors, makeColors) {
  if (colors.dayColors === undefined) {
    return makeColors(colors);
  }
  return makeShownColors(
    makeColors(colors.dayColors),
    colors.skyTint,
    colors.skyTintAmount,
    colors.nightShare,
  );
}

// Mixes two color sets that have the same names. Numbers in the sets mix too.
// amount 0 gives the first set, 1 gives the second.
export function mixColorSets(colors, otherColors, amount) {
  const mixed = {};
  for (const name of Object.keys(colors)) {
    const value = colors[name];
    const otherValue = otherColors[name];
    if (Array.isArray(value)) {
      mixed[name] = value.map((color, i) => mixColors(color, otherValue[i], amount));
    } else if (typeof value === "number") {
      mixed[name] = value + (otherValue - value) * amount;
    } else {
      mixed[name] = mixColors(value, otherValue, amount);
    }
  }
  return mixed;
}
