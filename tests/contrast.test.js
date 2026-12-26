// What must stay readable on a picture of snow, worked out from the colors of the page as the browser mixes them.
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

const css = readFileSync("src/page.css", "utf8");
const SNOW = [0xe9, 0xee, 0xf3];

// The color with this name as [red, green, blue, alpha].
function getColor(name) {
  const value = css.match(new RegExp(`${name}: (.+);`))[1];
  if (value.startsWith("#")) {
    return [1, 3, 5].map((at) => parseInt(value.slice(at, at + 2), 16)).concat(1);
  }
  return value.match(/[\d.]+/g).map(Number);
}

const mix = ([r, g, b, alpha], under) =>
  [r, g, b].map((part, i) => part * alpha + under[i] * (1 - alpha));

// As WCAG 2 has it.
function getLight(color) {
  const [r, g, b] = color.map((part) => {
    const share = part / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function getContrast(a, b) {
  const [dark, light] = [getLight(a), getLight(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}

test("the words of the search and the buttons read on snow with no shade", () => {
  const button = mix(getColor("--button-on-bright"), SNOW);
  for (const name of ["--quiet", "--text"]) {
    expect(getContrast(mix(getColor(name), button), button)).toBeGreaterThan(4.5);
  }
});

test("the ring of the focus stands out from its dark line, and that line from snow", () => {
  const [ring, line] = ["--text", "--space"].map((name) => mix(getColor(name), SNOW));
  expect(getContrast(ring, line)).toBeGreaterThan(3);
  expect(getContrast(line, SNOW)).toBeGreaterThan(3);
});
