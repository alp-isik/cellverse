// When a picture is too small to fill the window: it would grow more than 2.5 times for that.
import { expect, test } from "vitest";
import { isTooSmallFor } from "../src/cameras/picture-frame.js";

const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };

test.each([
  { size: { width: 320, height: 180 }, room: DESKTOP, isSmall: true },
  { size: { width: 320, height: 260 }, room: DESKTOP, isSmall: true },
  // Upright, the height decides: 844 / 260 is 3.2.
  { size: { width: 320, height: 260 }, room: PHONE, isSmall: true },
  { size: { width: 896, height: 504 }, room: DESKTOP, isSmall: false },
  { size: { width: 640, height: 480 }, room: DESKTOP, isSmall: false },
  { size: { width: 640, height: 480 }, room: PHONE, isSmall: false },
  { size: { width: 640, height: 480 }, room: { width: 1920, height: 1080 }, isSmall: true },
])("$size.width x $size.height in $room.width x $room.height", ({ size, room, isSmall }) => {
  expect(isTooSmallFor(size, room)).toBe(isSmall);
});
