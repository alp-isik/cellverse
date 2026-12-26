// The hand on the globe: drag to turn, wheel and pinch to zoom, and the keyboard. A press that did not move is a click.
// A finger moves the view at once. The wheel, the keys and the end of a pinch give the zoom a place to go to, and it glides there.
import { DEGREES } from "./sphere.js";
import { NEAREST } from "./view.js";
import { stepZoom } from "./zoom-spring.js";

// A finger is never quite still.
const CLICK_PIXELS = 6;
const WHEEL_ZOOM = 0.0016;
// How fast the zoom goes after its goal. A notch of a wheel or a key is a jump, so it gets a long glide. A trackpad moves in small
// steps and glides by itself, so the zoom stays close to the fingers.
const SOFT = 0.012;
const CLOSE = 0.034;
const NOTCH_PIXELS = 40;
// Two fingers on a trackpad that go apart come as a wheel with the Ctrl key, with very small steps.
const PINCH_ZOOM = 0.009;
// Fingers on the screen that let go while they zoom: no faster than this, in parts of the height for each ms.
const FASTEST_PINCH = 0.006;
// The first frame after a rest is a normal one. A frame counts no longer than the other number.
const FRAME_MS = 1000 / 60;
const REST_MS = 200;
const LONGEST_FRAME_MS = 50;
const KEY_ZOOM = 1.35;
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
// pointWithKey(x, y) for a key, touch(x, y) for a finger that may still become a tap, leave() when none does any more, press(x, y) for a
// click or Enter, and press(x, y, true) for a tap.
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
  // { x, y, distance, stiffness, isByKey }: where the zoom goes, and the point of the window that stays on its place.
  let zoom = null;
  let zoomSpeed = 0;
  // Tells the globe where the zoom ends, so the Earth there can load before.
  function setZoom(next) {
    zoom = next;
    zoomSpeed = next === null ? 0 : zoomSpeed;
    globe.zoomTarget = next;
  }

  // factor: how many times higher or lower than where the zoom goes now.
  function zoomBy(factor, { x, y }, stiffness, isByKey = false) {
    // It ends a flight now. So a flight that a frame meets is a newer wish than the zoom.
    globe.moveTo({});
    const height = ((zoom?.distance ?? view.distance) - 1) * factor;
    const farthest = Math.max(view.distance, globe.getHomeDistance());
    const distance = Math.min(farthest, Math.max(NEAREST, 1 + height));
    isGliding = false;
    setZoom({ x, y, distance, stiffness, isByKey });
    globe.requestDraw();
  }
  // Where the mouse rests over the globe, or null.
  let mouse = null;
  let isFollowing = false;
  let seen = globe.getStand();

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
    pinch = fingers.size === 2 ? { ...getPinch(), trail: [] } : null;
    if (event.pointerType !== "mouse") {
      showTap(at);
    }
  });

  // The dot that a finger would open stands out while it lies there. A drag or a second finger ends that.
  const showTap = ({ x, y }) => (start === null ? events.leave() : events.touch(x, y));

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
      pinch = { ...now, trail: [...getFresh(event.timeStamp, pinch.trail), toMoment(event, now)] };
      return;
    }
    if (start !== null && Math.hypot(at.x - start.x, at.y - start.y) < CLICK_PIXELS) {
      if (event.pointerType === "mouse") {
        events.point(at.x, at.y);
      } else {
        showTap(at);
      }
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

  const getFresh = (nowMs, moments = trail) => moments.filter(({ ms }) => nowMs - ms < THROW_MS);
  const toMoment = ({ timeStamp }, { apart }) => ({ apart, ms: timeStamp });

  // Fingers that let go while they zoom: the zoom goes on with their speed, slower and slower.
  function throwZoom(nowMs) {
    const moments = getFresh(nowMs, pinch.trail);
    if (moments.length < 2 || isCalm()) {
      return;
    }
    const [first, end] = [moments[0], moments.at(-1)];
    const wish = Math.log(first.apart / end.apart) / Math.max(1, end.ms - first.ms);
    const pinchSpeed = Math.min(FASTEST_PINCH, Math.max(-FASTEST_PINCH, wish));
    zoomBy(Math.exp(pinchSpeed / SOFT), pinch, SOFT);
    zoomSpeed = pinchSpeed;
  }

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
      throwZoom(event.timeStamp);
      // The finger that stays does not turn the globe with a jump.
      pinch = null;
      last = [...fingers.values()][0];
      trail = [];
      return;
    }
    if (start !== null && event.type === "pointerup") {
      const isFinger = event.pointerType !== "mouse";
      events.press(event.clientX, event.clientY, ...(isFinger ? [true] : []));
    } else if (!isCalm()) {
      throwGlobe(event.timeStamp);
    }
    if (start === null && mouse !== null) {
      isFollowing = isGliding;
      seen = globe.getStand();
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
      const pixels = event.deltaMode === 0 ? event.deltaY : event.deltaY * 33;
      const isNotch = Math.abs(pixels) >= NOTCH_PIXELS;
      const speedOfZoom = event.ctrlKey && !isNotch ? PINCH_ZOOM : WHEEL_ZOOM;
      const at = { x: event.clientX, y: event.clientY };
      zoomBy(Math.exp(pixels * speedOfZoom), at, isNotch ? SOFT : CLOSE);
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
    // Until the globe rests again, another dot may come to the middle.
    events.leave();
    if (key.zoom !== undefined) {
      zoomBy(key.zoom, middle, SOFT, true);
      return;
    }
    setZoom(null);
    globe
      .flyTo(getTurned(key), isCalm() ? 0 : KEY_MS)
      .then(() => events.pointWithKey(middle.x, middle.y));
  });

  // The mouse that rests stays on the Earth, or beside it, while the globe turns under it. After it the mouse points again.
  function followView() {
    const stand = globe.getStand();
    const isMoved = Object.keys(stand).some((name) => stand[name] !== seen[name]);
    seen = stand;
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
    const passedMs = nowMs - frameMs;
    const ms = passedMs > REST_MS ? FRAME_MS : Math.min(LONGEST_FRAME_MS, passedMs);
    frameMs = nowMs;
    if (globe.getTarget() !== null) {
      isGliding = false;
      setZoom(null);
    }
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
      const { x, y, stiffness, isByKey } = zoom;
      // The window may have got another size on the way: then the farthest point is nearer now.
      const distance = Math.min(zoom.distance, Math.max(view.distance, globe.getHomeDistance()));
      const next = stepZoom({ distance: view.distance, speed: zoomSpeed }, distance, stiffness, ms);
      zoomAt(zoom, isCalm() ? distance : next.distance);
      globe.placeCamera();
      zoomSpeed = next.speed;
      if (isCalm() || next.isAtRest) {
        setZoom(null);
        if (isByKey) {
          events.pointWithKey(x, y);
        }
      }
    }
    followView();
    return isGliding || zoom !== null || (isFollowing && !isTurning());
  });
}
