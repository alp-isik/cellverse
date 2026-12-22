// The time of the title in thin lines, like in the first seconds of a film. Each digit is a few round strokes, put on
// whole pixels, so the lines stay sharp. Our own drawing, no font and no license.

const HALF = Math.PI / 2;

// The strokes of a digit in a box of w x h: the line in the middle of the stroke.
const STROKES = {
  0: (p, w, h) => p.roundRect(0, 0, w, h, w / 2),
  1: (p, w, h) => {
    p.moveTo(0.18 * w, 0.2 * h);
    p.quadraticCurveTo(0.5 * w, 0.14 * h, 0.64 * w, 0);
    p.lineTo(0.64 * w, h);
  },
  2: (p, w, h) => {
    p.ellipse(w / 2, 0.29 * h, w / 2, 0.29 * h, 0, Math.PI * 1.06, Math.PI * 2);
    p.bezierCurveTo(w, 0.56 * h, 0.16 * w, 0.72 * h, 0, h);
    p.lineTo(w, h);
  },
  3: (p, w, h) => {
    p.ellipse(w / 2, 0.24 * h, 0.46 * w, 0.24 * h, 0, Math.PI * 1.1, Math.PI * 2 + HALF);
    p.ellipse(w / 2, 0.74 * h, w / 2, 0.26 * h, 0, -HALF, Math.PI * 0.9);
  },
  4: (p, w, h) => {
    p.moveTo(0.74 * w, h);
    p.lineTo(0.74 * w, 0);
    p.lineTo(0, 0.7 * h);
    p.lineTo(w, 0.7 * h);
  },
  5: (p, w, h) => {
    p.moveTo(0.92 * w, 0);
    p.lineTo(0.12 * w, 0);
    p.lineTo(0.05 * w, 0.46 * h);
    p.ellipse(w / 2, 0.68 * h, w / 2, 0.32 * h, 0, Math.PI * 1.22, Math.PI * 2.86);
  },
  6: (p, w, h) => {
    p.ellipse(w / 2, 0.68 * h, w / 2, 0.32 * h, 0, 0, Math.PI * 2);
    p.moveTo(0, 0.68 * h);
    p.bezierCurveTo(0, 0.36 * h, 0.34 * w, 0.12 * h, 0.8 * w, 0);
  },
  7: (p, w, h) => {
    p.moveTo(0, 0);
    p.lineTo(w, 0);
    p.bezierCurveTo(0.7 * w, 0.3 * h, 0.44 * w, 0.6 * h, 0.38 * w, h);
  },
  8: (p, w, h) => {
    p.ellipse(w / 2, 0.24 * h, 0.45 * w, 0.24 * h, 0, 0, Math.PI * 2);
    p.moveTo(w, 0.74 * h);
    p.ellipse(w / 2, 0.74 * h, w / 2, 0.26 * h, 0, 0, Math.PI * 2);
  },
  9: (p, w, h) => {
    p.ellipse(w / 2, 0.32 * h, w / 2, 0.32 * h, 0, 0, Math.PI * 2);
    p.moveTo(w, 0.32 * h);
    p.bezierCurveTo(w, 0.64 * h, 0.66 * w, 0.88 * h, 0.2 * w, h);
  },
};

// The digits, in pixels of the title canvas (2 for a unit of the picture). dots: the 2 dots of the colon, as shares of
// the height.
const DIGIT = { width: 30, height: 56, stroke: 3, gap: 12 };
const COLON = { width: 30, dots: [0.36, 0.68], size: 3 };
const PAIR = 2 * DIGIT.width + DIGIT.gap;
// Room for the soft edge of a stroke.
const ROOM = 2;

export const TIME_WIDTH = 2 * PAIR + COLON.width;
export const TIME_HEIGHT = DIGIT.height;
// How much room a digit takes: the 12-hour time has no first digit before 10, and starts there.
export const DIGIT_STEP = DIGIT.width + DIGIT.gap;

// The lit pixels of a time like "15:45" or " 3:45", as { x, y } from its top left. Every digit has the same room, also
// the 1 and a blank, so nothing moves when the time changes.
export function getTimePixels(time) {
  const canvas = new OffscreenCanvas(TIME_WIDTH + 2 * ROOM, TIME_HEIGHT + 2 * ROOM);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = DIGIT.stroke;
  const starts = [0, DIGIT_STEP, null, PAIR + COLON.width, PAIR + COLON.width + DIGIT_STEP];
  [...time].forEach((sign, i) => {
    if (starts[i] === null || sign === " ") {
      return;
    }
    ctx.save();
    ctx.translate(starts[i] + ROOM + DIGIT.stroke / 2, ROOM + DIGIT.stroke / 2);
    ctx.beginPath();
    STROKES[sign](ctx, DIGIT.width - DIGIT.stroke, DIGIT.height - DIGIT.stroke);
    ctx.stroke();
    ctx.restore();
  });
  for (const at of COLON.dots) {
    const left = PAIR + (COLON.width - COLON.size) / 2;
    ctx.fillRect(
      Math.round(ROOM + left),
      Math.round(ROOM + at * DIGIT.height - COLON.size / 2),
      COLON.size,
      COLON.size,
    );
  }
  const { data, width } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = [];
  for (let i = 0; i < data.length / 4; i++) {
    if (data[i * 4 + 3] > 127) {
      pixels.push({ x: (i % width) - ROOM, y: Math.floor(i / width) - ROOM });
    }
  }
  return pixels;
}
