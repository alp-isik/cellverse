// The globe on the page: the camera that looks at the Earth, and the drawing. It draws only when something changed: a part that
// moves says so in its frame, and everything else calls requestDraw.
import { PerspectiveCamera, Ray, Scene, Sphere, Vector2, Vector3, WebGLRenderer } from "three";
import { createAside } from "./aside.js";
import { createPixelSaver } from "./pixel-saver.js";
import { createView } from "./view.js";
import { DEGREES, toPlace, toSpherePoint } from "./sphere.js";

const VIEW_DEGREES = 30;
// The Earth fills so much of the height of the window, or of its width when that is smaller.
const HEIGHT_SHARE = 0.82;
const WIDTH_SHARE = 0.92;
const MOST_PIXELS = 2;
// On a window that is higher than wide, the Earth stands so much of the height above the middle, and higher where the words and
// buttons under it need the room.
const LIFT_SHARE = 0.07;
const WORDS_PIXELS = 290;

const EARTH = new Sphere(new Vector3(), 1);

// How much of the height of the window the whole Earth fills in its best size.
const getShare = (width, height) => Math.min(HEIGHT_SHARE, (WIDTH_SHARE * width) / height);

function getLift(width, height) {
  if (height <= width) {
    return 0;
  }
  const radius = (getShare(width, height) * height) / 2;
  const roomAbove = height / 2 - radius;
  const forWords = WORDS_PIXELS - roomAbove;
  return Math.min(roomAbove, Math.max(LIFT_SHARE * height, forWords));
}

// How far away the whole Earth shows in that size.
export function getHomeDistance(width, height) {
  const share = getShare(width, height);
  return 1 / Math.sin(Math.atan(share * Math.tan((VIEW_DEGREES / 2) * DEGREES)));
}

export function createGlobe(canvas, start) {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  const scene = new Scene();
  const camera = new PerspectiveCamera(VIEW_DEGREES, 1, 0.05, 100);
  const flights = createView({ distance: getHomeDistance(innerWidth, innerHeight), ...start });
  const { view } = flights;
  // The size of the window in CSS pixels, so nothing asks the page for it in a frame.
  const size = { width: 1, height: 1, lift: 0, shift: 0 };
  const aside = createAside();
  const frames = [];
  const pixels = createPixelSaver(Math.min(devicePixelRatio, MOST_PIXELS));
  let isAsked = false;

  function requestDraw() {
    if (!isAsked) {
      isAsked = true;
      requestAnimationFrame(draw);
    }
  }

  // The middle of the Earth goes up by the lift, and to the left by the shift.
  function placeInWindow() {
    const { width, height, lift } = size;
    const shift = aside.getShift(width, view.distance, getHomeDistance(width, height));
    if (shift !== size.shift) {
      size.shift = shift;
      camera.setViewOffset(width, height, shift, lift, width, height);
    }
  }

  function placeCamera() {
    placeInWindow();
    camera.position.set(...toSpherePoint(view.latitude, view.longitude)).setLength(view.distance);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
  }

  function draw(nowMs) {
    isAsked = false;
    let isMoving = flights.step(nowMs);
    isMoving = aside.step(nowMs) || isMoving;
    placeCamera();
    for (const frame of frames) {
      isMoving = frame(nowMs) === true || isMoving;
    }
    if (pixels.isTooSlow(nowMs, isMoving)) {
      renderer.setPixelRatio(pixels.getRatio());
    }
    renderer.render(scene, camera);
    if (isMoving) {
      requestDraw();
    }
  }

  function fitWindow() {
    size.width = innerWidth;
    size.height = innerHeight;
    renderer.setPixelRatio(pixels.getRatio());
    renderer.setSize(size.width, size.height, false);
    size.lift = getLift(size.width, size.height);
    camera.aspect = size.width / size.height;
    flights.setFarthest(getHomeDistance(size.width, size.height));
    // The window is new, so the place in it is new too.
    size.shift = NaN;
    placeInWindow();
    requestDraw();
  }

  // The place on the Earth under a point of the window, or null beside the Earth.
  const ray = new Ray();
  const hit = new Vector3();
  function pick(x, y) {
    const at = new Vector2((x / size.width) * 2 - 1, 1 - (y / size.height) * 2);
    ray.origin.copy(camera.position);
    ray.direction.set(at.x, at.y, 0.5).unproject(camera).sub(camera.position).normalize();
    return ray.intersectSphere(EARTH, hit) === null ? null : toPlace(hit.toArray());
  }

  // How much of a place we see from above: 1 in the middle of the Earth, 0 at its edge.
  const toEye = new Vector3();
  function getSteepness(place) {
    hit.set(...toSpherePoint(place.latitude, place.longitude));
    return toEye.copy(camera.position).sub(hit).normalize().dot(hit);
  }

  // How many degrees of the Earth lie under one pixel, in the middle of the window.
  const getDegreesPerPixel = () =>
    ((view.distance - 1) * 2 * Math.tan((VIEW_DEGREES / 2) * DEGREES)) / size.height / DEGREES;

  fitWindow();
  placeCamera();
  addEventListener("resize", fitWindow);
  // The graphics card can lose everything, such as on a phone after a pause. three.js brings it back with the next drawing.
  canvas.addEventListener("webglcontextrestored", requestDraw);

  return {
    canvas,
    view,
    size,
    aside,
    camera,
    scene,
    renderer,
    requestDraw,
    // Brings the camera to the view at once, for who asks for a place before the next drawing.
    placeCamera,
    pick,
    getSteepness,
    getDegreesPerPixel,
    // The point of the window that shows the middle of the Earth.
    getMiddle: () => ({ x: size.width / 2 - size.shift, y: size.height / 2 - size.lift }),
    getHomeDistance: () => getHomeDistance(size.width, size.height),
    // frame: called before each drawing with the time in ms. It gives true while it moves.
    onFrame: (frame) => frames.push(frame),
    moveTo(next) {
      flights.moveTo(next);
      requestDraw();
    },
    flyTo(target, ms) {
      requestDraw();
      return flights.flyTo(target, ms);
    },
  };
}
