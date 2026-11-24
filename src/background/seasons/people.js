// People who walk across the front of each season: 3 adults and 3 kids, in small groups. They are our
// own little characters in pixel art, with 2 pictures each that make the legs walk.
// In winter they wear coats, in summer light shirts. In the rain they stay home.

import { WIDTH, toFinePixel } from "../drawing/canvas.js";
import { tintColors } from "../drawing/colors.js";
import { drawColorPicture } from "../drawing/shapes.js";
import { getWeatherLook } from "../weather/weather.js";

// One character per PERSON_PIXEL: h is the hair, s the skin, c the shirt or coat, p the trousers.
// The first picture has the legs apart, the second has them together.
const ADULT = [
  [".h.", ".s.", "ccc", ".c.", ".c.", ".p.", "p.p", "p.p"],
  [".h.", ".s.", "ccc", ".c.", ".c.", ".p.", ".p.", ".p."],
];
const KID = [
  [".h.", ".s.", "ccc", ".c.", "p.p", "p.p"],
  [".h.", ".s.", "ccc", ".c.", ".p.", ".p."],
];

// Each person: kid or adult, hair and skin, a shirt for spring, summer and autumn, a coat for winter,
// trousers, and where it walks: its place in its group, the group's start and speed, and its way.
// direction is 1 to the right and -1 to the left.
const PEOPLE = [
  { picture: ADULT, hair: "#3a2a20", skin: "#f1c7a0", shirt: "#3f7fc4", coat: "#8a2f2a", trousers: "#2f3a4a", group: 0, gap: 0 },
  { picture: KID, hair: "#c8923a", skin: "#f1c7a0", shirt: "#e8c23a", coat: "#2f6a8a", trousers: "#3a4a6a", group: 0, gap: 4 },
  { picture: KID, hair: "#3a2a20", skin: "#f1c7a0", shirt: "#e06a8a", coat: "#d8d4c8", trousers: "#5a4a3a", group: 0, gap: 8 },
  { picture: ADULT, hair: "#1e1612", skin: "#8d5a3b", shirt: "#f2efe6", coat: "#3a4a3a", trousers: "#3a3a42", group: 1, gap: 0 },
  { picture: ADULT, hair: "#5a3a26", skin: "#c98f63", shirt: "#4f9a5a", coat: "#5a3a6a", trousers: "#2a2a30", group: 1, gap: 4 },
  { picture: KID, hair: "#1e1612", skin: "#c98f63", shirt: "#e8843a", coat: "#c8423a", trousers: "#2f3a4a", group: 2, gap: 0 },
];
const GROUPS = [
  { startX: 40, speed: 3, direction: 1 },
  { startX: 220, speed: 2.4, direction: -1 },
  { startX: 120, speed: 3.6, direction: 1 },
];
// Where the people walk: the bottom of their feet, near the front of the scene.
const WALK_Y = 177;
// A group walks off one side and comes back on the other after this much room.
const WALK_LOOP_ROOM = 30;
// The size of one pixel of a person, in grid steps. An adult is then 8 steps tall, like the bench.
const PERSON_PIXEL = 1;
// How often the legs change picture, in seconds.
const STEP_SECONDS = 0.25;

function mirrorPicture(rows) {
  return rows.map((row) => row.split("").reverse().join(""));
}

// Draws the people of a season. They walk at places in the scene, so each season has its own walkers.
export function drawPeople(season, time, sky) {
  if (getWeatherLook().rain > 0) {
    return;
  }
  const loopWidth = WIDTH + WALK_LOOP_ROOM;
  PEOPLE.forEach((person, i) => {
    const group = GROUPS[person.group];
    const groupX = (((group.startX + time * group.speed * group.direction) % loopWidth) + loopWidth) % loopWidth;
    // The others in a group walk behind the first one.
    const x = toFinePixel(groupX - WALK_LOOP_ROOM / 2 - person.gap * group.direction);
    let clothes = person.shirt;
    if (season === "winter") {
      clothes = person.coat;
    }
    const colors = tintColors({ h: person.hair, s: person.skin, c: clothes, p: person.trousers }, sky.colors.tint, sky.colors.tintAmount);
    const step = Math.floor(time / STEP_SECONDS + i) % 2;
    let rows = person.picture[step];
    if (group.direction < 0) {
      rows = mirrorPicture(rows);
    }
    drawColorPicture(rows, colors, x, WALK_Y - rows.length * PERSON_PIXEL, PERSON_PIXEL);
  });
}
