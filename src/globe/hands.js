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
// A globe that is thrown turns on and comes to rest softly: after so many ms about a third of its speed is left.
const GLIDE_MS = 400;
// In pixels for each ms. A hand can throw no faster than this, and slower than the other the globe stands still.
const FASTEST = 3;
const SLOWEST = 0.012;
// The speed of a throw comes from the last part of the drag. A hand that rests before it lets go throws nothing.
const THROW_MS = 80;
// Who stops a globe that turns so fast wants only that, and no camera.
const CATCH_SPEED = 0.08;

const KEYS = {
  ArrowLeft: { x: KEY_PIXELS, y: 0 },
  ArrowRight: { x: -KEY_PIXELS, y: 0 },
  ArrowUp: { x: 0, y: KEY_PIXELS },
  ArrowDown: { x: 0, y: -KEY_PIXELS },
  "+": { zoom: 1 / KEY_ZOOM },
  "=": { zoom: 1 / KEY_ZOOM },
  "-": { zoom: KEY_ZOOM },
};

// events: point(x, y) when the mouse looks at a point of the window, follow(x, y) while the globe turns under a mouse that rests,
// pointWithKey(x, y) for a key, leave() when none does any more, press(x, y) for a click, a tap or Enter.
// isTurning: true while the globe turns by itself.
export function addHands(canvas, globe, events, isCalm, isTurning) {
  const { view } = globe;
  const fingers = new Map();
  let start = null;
  let pinch = null;
  let last = null;
  // The last points of the drag.
  let trail = [];
  let speed = { x: 0, y: 0 };
  let isGliding = false;
  let zoom = null;
  // Tells the globe where the zoom ends, so the Earth there can load before.
  function setZoom(next) {
    zoom = next;
    globe.zoomTarget = next;
  }
  // Where the mouse rests over the globe, or null.
  let mouse = null;
  let isFollowing = false;
  let seen = { ...view };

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
    const isCatch = isGliding && Math.hypot(speed.x, speed.y) > CATCH_SPEED;
    isGliding = false;
    setZoom(null);
    start = fingers.size === 1 && !isCatch ? at : null;
    last = at;
    trail = [{ ...at, ms: event.timeStamp }];
    pinch = fingers.size === 2 ? getPinch() : null;
  });

  canvas.addEventListener("pointermove", (event) => {
    const at = { x: event.clientX, y: event.clientY };
    if (!fingers.has(event.pointerId)) {
      if (fingers.size === 0) {
        mouse = at;
        isFollowing = false;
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
    if (!canvas.classList.contains("is-held")) {
      start = null;
      mouse = null;
      events.leave();
      canvas.classList.add("is-held");
    }
    turn({ x: at.x - last.x, y: at.y - last.y });
    last = at;
    trail = [...getFresh(event.timeStamp), { ...at, ms: event.timeStamp }];
  });

  const getFresh = (nowMs) => trail.filter(({ ms }) => nowMs - ms < THROW_MS);

  function throwGlobe(nowMs) {
    const [first, ...rest] = getFresh(nowMs);
    if (rest.length === 0) {
      return;
    }
    const end = rest.at(-1);
    const ms = Math.max(1, end.ms - first.ms);
    const [x, y] = [(end.x - first.x) / ms, (end.y - first.y) / ms];
    const share = Math.min(1, FASTEST / Math.hypot(x, y));
    speed = { x: x * share, y: y * share };
    isGliding = true;
    globe.requestDraw();
  }

  function letGo(event) {
    if (!fingers.delete(event.pointerId)) {
      return;
    }
    canvas.classList.remove("is-held");
    // The mouse is back on the globe at once, also when the globe goes on turning. A finger has left it.
    mouse = event.pointerType === "mouse" ? { x: event.clientX, y: event.clientY } : null;
    if (pinch !== null) {
      // The finger that stays does not turn the globe with a jump.
      pinch = null;
      last = [...fingers.values()][0];
      trail = [];
      return;
    }
    if (start !== null && event.type === "pointerup") {
      events.press(event.clientX, event.clientY);
    } else if (!isCalm()) {
      throwGlobe(event.timeStamp);
    }
    if (start === null && mouse !== null) {
      isFollowing = isGliding;
      seen = { ...view };
      events[isGliding ? "follow" : "point"](mouse.x, mouse.y);
    }
    start = null;
  }
  canvas.addEventListener("pointerup", letGo);
  canvas.addEventListener("pointercancel", letGo);
  canvas.addEventListener("pointerleave", () => {
    if (fingers.size === 0) {
      mouse = null;
      events.leave();
    }
  });

  canvas.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      isGliding = false;
      const height = (zoom?.distance ?? view.distance) - 1;
      const pixels = event.deltaMode === 0 ? event.deltaY : event.deltaY * 33;
      setZoom({
        x: event.clientX,
        y: event.clientY,
        distance: 1 + height * Math.exp(pixels * WHEEL_ZOOM),
      });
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
    mouse = null;
    const target =
      key.zoom === undefined
        ? getTurned(key)
        : { ...view, distance: 1 + (view.distance - 1) * key.zoom };
    globe.flyTo(target, isCalm() ? 0 : KEY_MS).then(() => events.pointWithKey(middle.x, middle.y));
  });

  // The mouse that rests stays on the Earth, or beside it, while the globe turns under it. After it the mouse points again.
  function followView() {
    const isTurned = view.latitude !== seen.latitude || view.longitude !== seen.longitude;
    const isMoved = isTurned || view.distance !== seen.distance;
    seen = { ...view };
    if (mouse === null || canvas.inert) {
      return;
    }
    if (isMoved && zoom === null) {
      isFollowing = true;
      events.follow(mouse.x, mouse.y);
    } else if (isMoved || (isFollowing && !isTurning())) {
      isFollowing = false;
      events.point(mouse.x, mouse.y);
    }
  }

  let frameMs = 0;
  globe.onFrame((nowMs) => {
    const ms = Math.min(50, nowMs - frameMs);
    frameMs = nowMs;
    if (isGliding) {
      const share = Math.exp(-ms / GLIDE_MS);
      speed = { x: speed.x * share, y: speed.y * share };
      turn({ x: speed.x * ms, y: speed.y * ms });
      globe.placeCamera();
      if (Math.hypot(speed.x, speed.y) < SLOWEST) {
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
      if (Math.abs(way) < 0.002 * (view.distance - 1) || view.distance === before) {
        setZoom(null);
      }
    }
    followView();
    return isGliding || zoom !== null || (isFollowing && !isTurning());
  });
}
