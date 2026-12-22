// The list of all sprites of one frame, as the numbers that the graphics card reads. The life of a view adds them in
// any order: they are drawn from far to near.

import { MODE, PUPPET } from "./kinds.js";
import { SHEET, MOST_SQUARES } from "../puppets/sheet.js";
import { CORNER_NUMBERS, makeSkinList } from "../puppets/skin.js";

const MOST = 600;
export const NUMBERS_EACH = 16;
// The color of a lamp or a window for addGlow. A view with lamps of its own has its own color.
export const LAMP_LIGHT = [1, 0.76, 0.42];
// A foot lies on the same row as the ground under it, and must win.
const BIAS = 0.006;

// pieces: the sprites of the view by name: { x, y, width, height } in the sheet, and unit, how many of its pixels make
// one unit of the picture. middle: where it stands, from 0 (its left edge) to 1.
export function makeStage(pieces) {
  const numbers = new Float32Array(MOST * NUMBERS_EACH);
  let sprites = [];
  // The puppets of this frame, and where the next one finds room on their sheet.
  const skins = makeSkinList(MOST_SQUARES);
  let room = { x: 0, y: 0, high: 0 };

  // Puts a puppet on its sheet: draw(skins) adds its bent parts, around the point on the ground under it. Gives a piece for add:
  // { x, y, width, height, unit (how many pixels a unit is), middle, below (how many pixels of it lie under its foot) }.
  function makePuppet(draw, unit) {
    const mark = skins.getMark();
    draw(skins);
    const { numbers } = skins;
    let [left, top, right, bottom] = [0, 0, 0, 0];
    const end = skins.getMark() * 4 * CORNER_NUMBERS;
    for (let at = mark * 4 * CORNER_NUMBERS; at < end; at += CORNER_NUMBERS) {
      left = Math.min(left, numbers[at]);
      right = Math.max(right, numbers[at]);
      top = Math.min(top, numbers[at + 1]);
      bottom = Math.max(bottom, numbers[at + 1]);
    }
    const [x, y] = [Math.ceil(-left) + 4, Math.ceil(-top) + 4];
    const [width, height] = [x + Math.ceil(right) + 4, y + Math.ceil(bottom) + 4];
    if (room.x + width > SHEET.width) {
      room = { x: 0, y: room.y + room.high, high: 0 };
    }
    if (room.y + height > SHEET.height) {
      skins.dropSince(mark);
      return null;
    }
    skins.moveSince(mark, room.x + x, room.y + y);
    const piece = { x: room.x, y: room.y, width, height, unit, middle: x / width, isPuppet: true };
    room = { ...room, x: room.x + width, high: Math.max(room.high, height) };
    return { ...piece, below: height - y };
  }

  // piece: a name, or a puppet. x and foot: the middle of its lower edge, in units. far: how far away it is, see floor.js. size: 1 is as painted.
  // side: -1 turns it to the other side. turn: an angle around its foot. lean: how far its top is pushed, in units.
  // shown: how much of it is there, for a picture that comes pixel by pixel. part: a slice of it from left to right, as
  // shares of its width: then x is still the middle of the whole. wide: 1 as painted, less when it is turned away from
  // us. snow: how much of it lies on top, from 0 to 1.
  function add({ piece, x, foot, far, mode = MODE.plain, alpha = 1, side = 1, ...look }) {
    const box = piece.isPuppet ? piece : pieces[piece];
    if (box === undefined) {
      throw new Error("There is no sprite with the name " + piece);
    }
    const {
      size = 1,
      stretch = 1,
      wide = 1,
      turn = 0,
      lean = 0,
      order,
      shown = 1,
      part = [0, 1],
      snow = 0,
    } = look;
    const share = part[1] - part[0];
    const width = (box.width / box.unit) * size * wide;
    const { middle = 0.5 } = box;
    push({
      far: far - BIAS,
      order,
      mode: box.isPuppet ? mode + PUPPET : mode,
      box: [box.x + part[0] * box.width, box.y, share * box.width, box.height],
      place: [
        x + ((part[0] + part[1]) / 2 - middle) * width * side,
        foot,
        share * width,
        (box.height / box.unit) * size * stretch,
      ],
      shown,
      alpha,
      turn: [turn, lean, snow, side],
    });
  }

  // A figure of numbers in the colors of a row of the palettes (see walkers.js). box: { x, y, width, height } in its
  // sheet. width and height: its size in the picture.
  function addFigure({ box, x, foot, width, height, far, order, mode, palette, side, ...look }) {
    const { alpha = 1, lean = 0 } = look;
    push({
      far: far - BIAS,
      order,
      mode,
      box: [box.x, box.y, box.width, box.height],
      place: [x, foot, width, height],
      alpha,
      turn: [0, lean, -1 - palette, side],
    });
  }

  // A thin line from one place to the other, in units. color: [r, g, b] from 0 to 1.
  function addLine(from, to, { width, color, far, alpha = 1 }) {
    const across = to.x - from.x;
    const down = to.y - from.y;
    push({
      far: far - BIAS,
      mode: MODE.line,
      box: [...color, 1],
      place: [from.x, from.y, width, Math.hypot(across, down)],
      alpha,
      turn: [Math.atan2(across, -down), 0, 0, 1],
    });
  }

  // A light that shines by itself. star: how bright its middle is.
  function addGlow({ x, y, radius, color, far, alpha, star = 1 }) {
    push({
      far: far - BIAS,
      mode: MODE.glow,
      box: [...color, 1],
      place: [x, y + radius, 2 * radius, 2 * radius],
      alpha,
      turn: [0, 0, star, 1],
    });
  }

  function push(sprite) {
    if (sprites.length < MOST) {
      sprites.push(sprite);
    }
  }

  // A shadow lies nearer than its figure, but is drawn before it: order says so.
  const getOrder = ({ order, far }) => (order === undefined ? far : order - BIAS);

  // Gives { numbers, count } for the screen, and starts an empty list.
  function take() {
    const sorted = sprites
      .map((sprite, order) => ({ sprite, order }))
      .sort((a, b) => getOrder(b.sprite) - getOrder(a.sprite) || a.order - b.order);
    sorted.forEach(({ sprite: { box, place, far, mode, alpha, turn, shown = 1 } }, i) => {
      numbers.set([...box, ...place, far, mode, alpha, shown, ...turn], i * NUMBERS_EACH);
    });
    sprites = [];
    room = { x: 0, y: 0, high: 0 };
    return { numbers, count: sorted.length, puppets: skins.take() };
  }

  return { add, makePuppet, addFigure, addLine, addGlow, take, pieces };
}
