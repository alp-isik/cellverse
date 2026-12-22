// Puts the boat of a view (life/boat.js) on the screen: the graphics card draws it between its pixels, and without a card
// it is drawn into the field like everybody else.

import { FROZEN } from "./land.js";
import { getWind } from "./wind.js";
import {
  drawFlatBoat,
  getBoatMove,
  getBoatRings,
  getBoatRoom,
  getRopeNumbers,
} from "../life/boat.js";

// The part of the picture that the boat, its rope and its mirror image can reach, in units of its painting.
const REACH = { x: 44, y: 8, width: 70, height: 60 };

export function makeBoat(view, { land, field, screen, grid, piece, layer }) {
  const { unit } = grid;
  const { boat } = land;
  const place = view.boat;
  const rope = getRopeNumbers(piece.palette, layer);
  const top = boat.top + REACH.y * unit;
  const size = { width: REACH.width * unit, height: REACH.height * unit };

  // How far down the boat goes in each column, for its mirror image: one more row under its numbers.
  function getFeet() {
    return Uint16Array.from({ length: boat.width }, (_, column) => {
      let line = boat.height;
      while (line > 0 && !boat.isSolid(column, line - 1)) {
        line--;
      }
      return line;
    });
  }

  // Call this when the land has a new dress, or when the camera moved.
  function update(shifts) {
    if (screen.isFlat) {
      return;
    }
    const left = boat.left + REACH.x * unit + shifts.getRow(boat.foot);
    const room = getBoatRoom(field, { left, top, ...size, foot: boat.foot }, grid.getIndex);
    screen.setNumbers("uBoatRoom", room, size.width);
    const numbers = new Uint16Array(boat.width * (boat.height + 1));
    numbers.set(boat.numbers);
    numbers.set(getFeet(), boat.numbers.length);
    screen.setNumbers("uBoat", numbers, boat.width);
  }

  // Gives { rings, values }: values are for the shader.
  function draw({ time, season, weather, shifts }) {
    const isAfloat = season.ice < FROZEN;
    const wind = getWind(boat.left / unit + 80, time, weather.wind, weather.side);
    const move = getBoatMove(time, wind, isAfloat);
    const shift = shifts.getRow(boat.foot);
    const middle = {
      x: boat.left / unit + place.middle.x + place.move.x,
      y: boat.top / unit + place.middle.y + place.move.y,
    };
    const rings = isAfloat ? getBoatRings(time, wind, middle) : [];
    if (screen.isFlat) {
      drawFlatBoat(field, boat, { place, move, shift, isAfloat, layer, rope, unit });
      return { rings, values: {} };
    }
    const { from, to, sag } = place.rope;
    const x = (middle.x + move.x) * unit + shift;
    const y = (middle.y + move.y) * unit;
    const [sine, cosine] = [Math.sin(move.turn), Math.cos(move.turn)];
    // The end of the rope goes with the bow.
    const bow = { x: (to.x - place.middle.x) * unit, y: (to.y - place.middle.y) * unit };
    const values = {
      uHasBoat: true,
      uIsAfloat: isAfloat,
      uBoatBox: [boat.left + REACH.x * unit + shift, top, size.width, size.height],
      uBoatPlace: [x, y, sine, cosine],
      uBoatMiddle: [place.middle.x * unit, place.middle.y * unit],
      uRope: [
        boat.left + from.x * unit + shift,
        boat.top + from.y * unit,
        x + bow.x * cosine - bow.y * sine,
        y + bow.x * sine + bow.y * cosine,
      ],
      uRopeLook: [sag * unit, ...rope],
    };
    return { rings, values };
  }

  return { update, draw };
}
