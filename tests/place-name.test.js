// A very long place name is cut, so it stays readable on a phone.

import { describe, expect, it } from "vitest";

// The elements of the place name in index.html. place-name.js finds them when it loads.
document.body.insertAdjacentHTML(
  "beforeend",
  `<button id="place"></button>
   <canvas id="place-pixels"></canvas>
   <canvas id="place-search-icon"></canvas>
   <canvas id="place-home-icon"></canvas>
   <span id="place-text"></span>`,
);
const { shortenPlaceName } = await import("../src/ui/place-name.js");

describe("shortenPlaceName", () => {
  it("keeps a normal name as it is", () => {
    expect(shortenPlaceName("Tromsø, Norway")).toBe("Tromsø, Norway");
  });

  it("cuts a very long name to 40 characters, with ... at the end", () => {
    const shortName = shortenPlaceName(
      "Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch, United Kingdom",
    );
    expect(shortName).toBe("Llanfairpwllgwyngyllgogerychwyrndrobw...");
    expect(shortName.length).toBe(40);
  });
});
