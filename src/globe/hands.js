// The hand on the globe: drag to turn, wheel and pinch to zoom, and the keyboard. A press that did not move is a click.
// All of it changes the view at once, and draws in the next frame.
import { DEGREES } from "./sphere.js";

// A finger is never quite still.
const CLICK_PIXELS = 6;
const WHEEL_ZOOM = 0.0016;
// The zoom of the wheel comes softly: each frame it goes this part of the way that is left, at 60 frames a second.
const ZOOM_SHARE = 0.25;
const KEY_ZOOM = 1.25;
const KEY_PIXELS = 60;
const KEY_MS = 160;
// After a drag the globe glides out, and stands still after about half a second.
const GLIDE_MS = 110;
const SLOWEST_GLIDE = 0.02;
const HOLD_MS = 60;

const KEYS = {
  ArrowLeft: { x: KEY_PIXELS, y: 0 },
  ArrowRight: { x: -KEY_PIXELS, y: 0 },
  ArrowUp: { x: 0, y: KEY_PIXELS },
  ArrowDown: { x: 0, y: -KEY_PIXELS },
  "+": { zoom: 1 / KEY_ZOOM },
  "=": { zoom: 1 / KEY_ZOOM },
  "-": { zoom: KEY_ZOOM },
};

// events: point(x, y) when the mouse or a key looks at a point of the window, leave() when none does any more,
// press(x, y) for a click, a tap or Enter.
export function addHands(canvas, globe, events, isCalm) {
  const { view } = globe;
  const fingers = new Map();
  let start = null;
  let pinch = null;
  let last = null;
  let speed = { x: 0, y: 0 };
  let isGliding = false;
  let zoom = null;

  // Where the globe turns when it follows the hand for so many pixels.
  function getTurned({ x, y }) {
    const degrees = globe.getDegreesPerPixel();
    return {
      latitude: view.latitude + y * degrees,
      longitude: view.longitude - (x * degrees) / Math.cos(view.latitude * DEGREES),
    };
  }

  const turn = (pixels) => globe.moveTo(getTurned(pixels));

  // Zooms so that the place under a point of the window stays there.
  function zoomAt({ x, y }, distance) {
    const before = globe.pick(x, y);
    globe.moveTo({ distance });
    globe.placeCamera();
    const after = globe.pick(x, y);
    if (before !== null && after !== null) {
      globe.moveTo({
        latitude: view.latitude + before.latitude - after.latitude,
        longitude: view.longitude + before.longitude - after.longitude,
      });
    }
  }

  function getPinch() {
    const [a, b] = [...fingers.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, apart: Math.hypot(a.x - b.x, a.y - b.y) };
  }

  canvas.addEventListener("pointerdown", (event) => {
    // A third finger does nothing.
    if (event.button !== 0 || fingers.size === 2) {
      return;
    }
    canvas.setPointerCapture(event.pointerId);
    const at = { x: event.clientX, y: event.clientY };
    fingers.set(event.pointerId, at);
    isGliding = false;
    zoom = null;
    speed = { x: 0, y: 0 };
    start = fingers.size === 1 ? at : null;
    last = { ...at, ms: event.timeStamp };
    pinch = fingers.size === 2 ? getPinch() : null;
  });

  canvas.addEventListener("pointermove", (event) => {
    const at = { x: event.clientX, y: event.clientY };
    if (!fingers.has(event.pointerId)) {
      if (fingers.size === 0) {
        events.point(at.x, at.y);
      }
      return;
    }
    fingers.set(event.pointerId, at);
    if (pinch !== null && fingers.size === 2) {
      const now = getPinch();
      turn({ x: now.x - pinch.x, y: now.y - pinch.y });
      zoomAt(now, 1 + ((view.distance - 1) * pinch.apart) / now.apart);
      pinch = now;
      return;
    }
    if (start !== null && Math.hypot(at.x - start.x, at.y - start.y) < CLICK_PIXELS) {
      return;
    }
    if (start !== null) {
      start = null;
      events.leave();
      canvas.classList.add("is-held");
    }
    const moved = { x: at.x - last.x, y: at.y - last.y };
    const ms = Math.max(1, event.timeStamp - last.ms);
    speed = { x: moved.x / ms, y: moved.y / ms };
    last = { ...at, ms: event.timeStamp };
    turn(moved);
  });

  function letGo(event) {
    if (!fingers.delete(event.pointerId)) {
      return;
    }
    canvas.classList.remove("is-held");
    if (pinch !== null) {
      // The finger that stays does not turn the globe with a jump.
      pinch = null;
      last = { ...[...fingers.values()][0], ms: event.timeStamp };
      return;
    }
    if (start !== null && event.type === "pointerup") {
      events.press(event.clientX, event.clientY);
    } else if (!isCalm() && event.timeStamp - last.ms < HOLD_MS) {
      isGliding = true;
      globe.requestDraw();
    }
    start = null;
  }
  canvas.addEventListener("pointerup", letGo);
  canvas.addEventListener("pointercancel", letGo);
  canvas.addEventListener("pointerleave", () => fingers.size === 0 && events.leave());

  canvas.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      isGliding = false;
      const height = (zoom?.distance ?? view.distance) - 1;
      const pixels = event.deltaMode === 0 ? event.deltaY : event.deltaY * 33;
      zoom = {
        x: event.clientX,
        y: event.clientY,
        distance: 1 + height * Math.exp(pixels * WHEEL_ZOOM),
      };
      globe.requestDraw();
    },
    { passive: false },
  );

  canvas.addEventListener("keydown", (event) => {
    const middle = globe.getMiddle();
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      events.press(middle.x, middle.y);
      return;
    }
    const key = KEYS[event.key];
    if (key === undefined || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    event.preventDefault();
    const target =
      key.zoom === undefined
        ? getTurned(key)
        : { ...view, distance: 1 + (view.distance - 1) * key.zoom };
    globe.flyTo(target, isCalm() ? 0 : KEY_MS).then(() => events.point(middle.x, middle.y));
  });

  let frameMs = 0;
  globe.onFrame((nowMs) => {
    const ms = Math.min(50, nowMs - frameMs);
    frameMs = nowMs;
    if (isGliding) {
      const share = Math.exp(-ms / GLIDE_MS);
      speed = { x: speed.x * share, y: speed.y * share };
      turn({ x: speed.x * ms, y: speed.y * ms });
      globe.placeCamera();
      if (Math.hypot(speed.x, speed.y) < SLOWEST_GLIDE) {
        isGliding = false;
      }
    }
    if (zoom !== null) {
      const way = zoom.distance - view.distance;
      const before = view.distance;
      const share = isCalm() ? 1 : 1 - (1 - ZOOM_SHARE) ** (ms / 16.7);
      zoomAt(zoom, view.distance + way * share);
      globe.placeCamera();
      // It has arrived, or it cannot go nearer or farther.
      if (Math.abs(way) < 0.002 || view.distance === before) {
        zoom = null;
      }
    }
    return isGliding || zoom !== null;
  });
}
