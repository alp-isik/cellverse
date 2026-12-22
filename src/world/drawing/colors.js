// Color tools: mixing colors and whole color sets.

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
