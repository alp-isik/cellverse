// The quay: the row of the horizon, how high we stand over the stones in meters, and where people come from and stop, in
// units.

export const HORIZON = 219;
export const EYE = 1.4;

// They come around the far corner of the warehouse, or over the quay from the left edge.
export const CORNER = { x: 126, foot: 232.4 };
export const QUAY = { x: 176, foot: 239 };
export const LEFT = { x: -46, foot: 318 };
// Next to the water: the bollard of the sailor, the one of the ship, and between them.
export const SEAT = { x: 293, foot: 266 };
export const EDGE = { x: 300, foot: 283 };
export const BOLLARD = { x: 326, foot: 292 };
export const FAR_EDGE = { x: 264, foot: 252 };

// The street lamps: the middle of the glass, the row of the foot, how far the light reaches, and the size of its glow.
export const LAMPS = [
  { x: 89, y: 96, foot: 300, reach: 120, glow: 30 },
  { x: 166.5, y: 165, foot: 258, reach: 62, glow: 16 },
  { x: 192.5, y: 193.5, foot: 242, reach: 36, glow: 9 },
];
