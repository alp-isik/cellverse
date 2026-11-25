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
// Without it, the shaded snow at night was almost as dark as the rock.
const MOONLIT_COLOR_NAMES = ["mountainSnow", "farMountainSnow", "mountainSnowShade"];
const MOONLIT_TINT_SHARE = 0.7;

// Returns a copy of a color set, with every color mixed toward the tint color.
// This makes the ground dark at night and warm at dusk. A number in the set, like frostShare (see
// frost.js), stays as it is.
export function tintColors(colors, tintColor, amount) {
  const tinted = {};
  for (const name of Object.keys(colors)) {
    const value = colors[name];
    if (typeof value === "number") {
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
