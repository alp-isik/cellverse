// The picture of a camera opens out of its dot on the globe, and shrinks back into it. A round hole with a soft edge grows from the dot,
// and the picture grows in it. Both follow the dot while the globe flies. When it is open nothing of this is left: only the picture.
const OPEN_MS = 500;
export const CLOSE_MS = 460;
// Someone does not want to wait: the rest goes so many times faster.
const HURRY = 4;
// In the calm way the picture only fades. page.css has the same time.
const FADE_MS = 400;
// Half of the width of the hole in page.css, and how much of it is solid before the soft edge.
const HOLE_PIXELS = 256;
const SOLID = 0.72;
const DOT_PIXELS = 8;
// The hole grows slowly at first and then faster, as a thing that comes near.
const GROWTH = 2.2;
const FIRST_ZOOM = 0.5;
// While it is so little open, the picture comes out of nothing.
const FADE_SHARE = 0.22;
const FRAME_MS = 1000 / 60;
const WARM_UP_MS = { wait: 1500, stay: 200 };

const clamp = (value, least, most) => Math.min(most, Math.max(least, value));

// The hole at one moment. open: 0 to 1. x and y: the dot in the window. zoom: the size of the picture in it, never so small that its
// straight edge shows in the hole.
export function getHole(open, { x, y }, { width, height }) {
  const corner = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
  const radius = DOT_PIXELS + (corner / SOLID - DOT_PIXELS) * open ** GROWTH;
  const edge = Math.max(1, Math.min(x, width - x, y, height - y));
  const wish = FIRST_ZOOM + (1 - FIRST_ZOOM) * (1 - (1 - open) ** 2);
  return { radius, zoom: Math.min(1, Math.max(wish, radius / edge)) };
}

// room: the element with the pictures, inside of the hole.
export function createOpening(globe, room, isCalm) {
  const hole = room.parentElement;
  let place = null;
  let open = 0;
  let goal = 0;
  let pace = 1;
  // The time of the last step, or null before the first one.
  let lastMs = null;
  // From one dot straight to the next: how far the hole still is from the new one.
  let shift = null;

  function getMiddle() {
    const { width, height } = globe.size;
    const { x, y } = globe.getPoint(place);
    const share = shift === null ? 0 : (1 - open) / (1 - shift.open);
    return {
      x: clamp(x + share * (shift?.x ?? 0), 0, width),
      y: clamp(y + share * (shift?.y ?? 0), 0, height),
    };
  }

  // Only transform and opacity change. The hole grows, and the room in it does the opposite, so the picture stays where it is.
  function draw() {
    const isMoving = open > 0 ? open < 1 : goal === 1;
    hole.classList.toggle("is-moving", isMoving);
    if (!isMoving) {
      hole.style.transform = "";
      hole.style.opacity = "";
      room.style.transform = "";
      return;
    }
    const { x, y } = getMiddle();
    const { radius, zoom } = getHole(open, { x, y }, globe.size);
    const size = radius / HOLE_PIXELS;
    const inside = zoom / size;
    hole.style.transform = `translate(${x - radius}px, ${y - radius}px) scale(${size})`;
    hole.style.opacity = Math.min(1, open / FADE_SHARE);
    room.style.transform = `translate(${HOLE_PIXELS - x * inside}px, ${HOLE_PIXELS - y * inside}px) scale(${inside})`;
  }

  // The first soft edge on a page holds the graphics card for a moment, and that would be in the middle of the first flight. So a hole
  // that nobody can see comes and goes before. page.css makes it a dark point in the dark corner of space.
  setTimeout(() => {
    if (open === goal && open === 0) {
      hole.classList.add("is-warming-up");
      setTimeout(() => hole.classList.remove("is-warming-up"), WARM_UP_MS.stay);
    }
  }, WARM_UP_MS.wait);

  globe.onFrame((nowMs) => {
    if (open === goal) {
      return false;
    }
    const passedMs = lastMs === null ? FRAME_MS : nowMs - lastMs;
    lastMs = nowMs;
    const step = (passedMs * pace) / (goal === 1 ? OPEN_MS : CLOSE_MS);
    open = goal === 1 ? Math.min(1, open + step) : Math.max(0, open - step);
    draw();
    if (open === 0) {
      room.replaceChildren();
    }
    return open !== goal;
  });

  return {
    // isStill: the picture has its place at once, and only fades in.
    open(camera, isStill) {
      if (goal === 1) {
        return;
      }
      goal = 1;
      hole.classList.remove("is-warming-up");
      lastMs = null;
      const before = open > 0 ? getMiddle() : null;
      place = camera;
      shift = null;
      if (isStill) {
        open = 1;
      } else if (before !== null) {
        const { x, y } = globe.getPoint(place);
        shift = { x: before.x - x, y: before.y - y, open };
      }
      draw();
      globe.requestDraw();
    },
    // Another camera takes the place of this one, and the hole does not move for that. It closes into the new dot.
    moveTo(camera) {
      place = camera;
      if (goal === 1) {
        open = 1;
        draw();
      }
    },
    // It also starts a new way: a hurry from before does not count for it.
    close() {
      pace = 1;
      if (goal === 0) {
        return;
      }
      goal = 0;
      lastMs = null;
      shift = null;
      if (!isCalm()) {
        globe.requestDraw();
        return;
      }
      open = 0;
      draw();
      for (const picture of room.children) {
        picture.classList.add("is-leaving");
        setTimeout(() => picture.remove(), FADE_MS);
      }
    },
    // Also before the picture is here: then it opens faster.
    hurry() {
      pace = HURRY;
    },
  };
}
