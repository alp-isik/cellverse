// How large a dot is: as large as the room around it lets it be. Alone it has its full size, in a crowd the important ones stay large and
// the others get smaller, down to a fine point. So almost every camera shows, and no two of them touch.
//
// All in pixels of the page. A gap is the way from a dot to the nearest one that is more important (dot-gaps.js).

// The radius of the core of the largest dot, and the size of the others next to it.
const RADIUS = 2.2;
const GOOD_SIZE = 1.2;
export const LARGEST_RADIUS = RADIUS * GOOD_SIZE;
// This part of its gap is the radius of a dot.
const PART = 0.24;
// A dot with a smaller gap would touch the one beside it, also as the finest point. It comes softly from there to the other number.
export const LEAST_GAP = 4.4;
const FULL_GAP = 5.4;
// Half of the way in, a dot shows enough to be pressed.
const PRESS_GAP = (LEAST_GAP + FULL_GAP) / 2;
// The ring of a saved camera needs so much more room than the core of its dot.
const RING_ROOM = 3.6;

// The dot that a press would open, whatever its size was: the radius of its core and of its ring. All others keep out of the ring.
export const CHOSEN_RADIUS = 3;
export const CHOSEN_RING = 5.4;
const CHOSEN_ROOM = CHOSEN_RING + 1.2;

// size: of its list, as in DOT_LOOKS.
export const getFullRadius = (size, isGood) => RADIUS * size * (isGood ? GOOD_SIZE : 1);

// The room of a dot: gap, or less when the ring of a saved camera is near. ringGap: the way to that camera.
export const getRoom = (gap, ringGap) => Math.min(gap, ringGap - RING_ROOM);
export const getRadius = (room, full) => (room > LEAST_GAP ? Math.min(full, PART * room) : 0);
export const hasRoom = (room) => room > PRESS_GAP;
// The same dot while another one is chosen, so many pixels away.
export const getRadiusBeside = (radius, away) => Math.max(0, Math.min(radius, away - CHOSEN_ROOM));

const float = (number) => number.toFixed(3);

// The same four for the graphics card.
export const DOT_SIZE = `
const float CHOSEN_RADIUS = ${float(CHOSEN_RADIUS)};
const float CHOSEN_RING = ${float(CHOSEN_RING)};
float getRoom(float gap, float ringGap) {
  return min(gap, ringGap - ${float(RING_ROOM)});
}
float getRadius(float room, float full) {
  return min(full, ${float(PART)} * room);
}
float getShare(float room) {
  return smoothstep(${float(LEAST_GAP)}, ${float(FULL_GAP)}, room);
}
float getRadiusBeside(float radius, float away) {
  return max(0.0, min(radius, away - ${float(CHOSEN_ROOM)}));
}`;
