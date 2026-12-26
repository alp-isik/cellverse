// The globe on the page: the camera that looks at the Earth, and the drawing. It draws only when something changed: a part that
// moves says so in its frame, and everything else calls requestDraw.
import { PerspectiveCamera, Ray, Scene, Sphere, Vector2, Vector3, WebGLRenderer } from "three";
import { createPixelSaver } from "./pixel-saver.js";
import { VIEW_DEGREES, createSeatGlide, getSeat } from "./seat.js";
import { createView } from "./view.js";
import { DEGREES, toPlace, toSpherePoint } from "./sphere.js";

const MOST_PIXELS = 2;

// The browser says another number after a zoom of the page, and on another screen.
const getScreenRatio = () => Math.min(devicePixelRatio, MOST_PIXELS);

const EARTH = new Sphere(new Vector3(), 1);

// An error in one part never stops the globe. The browser still reports it as any other error that nobody caught.
function runFrame(frame, nowMs) {
  try {
    return frame(nowMs) === true;
  } catch (error) {
    reportError(error);
    return false;
  }
}

export function createGlobe(canvas, start) {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  const scene = new Scene();
  const camera = new PerspectiveCamera(VIEW_DEGREES, 1, 0.01, 100);
  const flights = createView({ distance: getSeat(innerWidth, innerHeight).distance, ...start });
  const { view } = flights;
  // The size of the window in CSS pixels, so nothing asks the page for it in a frame.
  // seat: where the Earth stands, or where it stands at the end of its way there.
  const size = { width: 1, height: 1, seat: null };
  let cover;
  const frames = [];
  const pixels = createPixelSaver(getScreenRatio());
  let isAsked = false;

  function requestDraw() {
    if (!isAsked) {
      isAsked = true;
      requestAnimationFrame(draw);
    }
  }

  function placeCamera() {
    camera.position.set(...toSpherePoint(view.latitude, view.longitude)).setLength(view.distance);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
  }

  function draw(nowMs) {
    // What a part asks for in its frame is in this drawing already.
    isAsked = true;
    let isMoving = seatGlide.step(nowMs);
    isMoving = flights.step(nowMs) || isMoving;
    placeCamera();
    for (const frame of frames) {
      isMoving = runFrame(frame, nowMs) || isMoving;
    }
    isAsked = false;
    if (pixels.hasNewRatio(nowMs, isMoving)) {
      renderer.setPixelRatio(pixels.getRatio());
    }
    renderer.render(scene, camera);
    if (isMoving) {
      requestDraw();
    }
  }

  // Space still fills the whole window, only its middle moves with the Earth.
  const seatGlide = createSeatGlide(({ x, y, distance }) => {
    const { width, height } = size;
    flights.setFarthest(distance);
    camera.setViewOffset(width, height, width / 2 - x, height / 2 - y, width, height);
  });

  function takeSeat(ms) {
    size.seat = getSeat(size.width, size.height, cover);
    seatGlide.moveTo(size.seat, ms);
    requestDraw();
  }

  function fitWindow() {
    size.width = innerWidth;
    size.height = innerHeight;
    pixels.setFullRatio(getScreenRatio());
    renderer.setPixelRatio(pixels.getRatio());
    renderer.setSize(size.width, size.height, false);
    camera.aspect = size.width / size.height;
    takeSeat(0);
  }

  // A window that moves to another screen can keep its size, and then no resize comes. Each question is for one ratio.
  function followScreen() {
    const isSameScreen = matchMedia(`(resolution: ${devicePixelRatio}dppx)`);
    isSameScreen.addEventListener(
      "change",
      () => {
        fitWindow();
        followScreen();
      },
      { once: true },
    );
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

  // The point of the window where a place lies, also when the Earth hides it.
  function getPoint({ latitude, longitude }) {
    const { x, y } = hit.set(...toSpherePoint(latitude, longitude)).project(camera);
    return { x: ((x + 1) / 2) * size.width, y: ((1 - y) / 2) * size.height };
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
  followScreen();
  // The graphics card can lose everything, such as on a phone after a pause. three.js brings it back with the next drawing.
  canvas.addEventListener("webglcontextrestored", requestDraw);

  return {
    canvas,
    view,
    size,
    camera,
    scene,
    renderer,
    requestDraw,
    // Where a flight ends, or null.
    getTarget: flights.getTarget,
    // Where the zoom of the wheel ends: { x, y, distance }, with the point of the window that stays on its place, or null.
    zoomTarget: null,
    // Brings the camera to the view at once, for who asks for a place before the next drawing.
    placeCamera,
    pick,
    getPoint,
    getSteepness,
    getDegreesPerPixel,
    // The point of the window that shows the middle of the Earth.
    getMiddle: () => ({ x: size.seat.x, y: size.seat.y }),
    // The view, and where the Earth stands in the window at this moment. Who compares two of them knows if the Earth moved.
    getStand: () => ({ ...view, x: camera.view.offsetX, y: camera.view.offsetY }),
    // How far away the whole Earth shows in its best size.
    getHomeDistance: () => size.seat.distance,
    // Something covers the window from the right or from the bottom, in pixels: the Earth moves aside.
    setCover(nextCover, ms) {
      cover = nextCover;
      takeSeat(ms);
    },
    // frame: called before each drawing with the time in ms. It gives true while it moves. Gives a function that ends it, not from a frame.
    onFrame(frame) {
      frames.push(frame);
      return () => frames.splice(frames.indexOf(frame), 1);
    },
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
