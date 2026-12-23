// The Globe view: the whole Earth from space, in place of the scene. It shows the real land and sea (see world-map.js), the line
// between day and night for the page time, city lights on the night side (see city-lights.js), and a dot on the shown place.
// The cities with paintings of their own get buttons (see ui/globe-city-buttons.js). Key G and the round globe button turn it on and
// off, ?globe in the address opens it, and so does a first visit.
// A drag or Shift and the arrow keys turn the globe. After a drag it glides on and slows down. The wheel, 2 fingers, + and -
// bring it nearer (see globe-zoom.js). The camera stays still against the sun, so the Earth turns under it with the page time,
// like the real Earth: the line between day and night stays in place, and the land moves.
// A click on a city (see ui/globe-press.js) zooms into it, and its scene fades in (zoomGlobeTo). The way out of the
// scene is the same way backward (see globe-transition.js).

import { prefersLessMotion } from "../../core/device.js";
import { getTestValue, setTestValue } from "../../core/test-values.js";
import { getCurrentHour, getPageTime } from "../../core/time.js";
import { hasSavedPlace, place } from "../../place/place.js";
import { canvas, getCoverScale } from "../drawing/canvas.js";
import {
  getDragTurn,
  getSunPoint,
  getViewLatitude,
  getViewLongitude,
  getZoomTurn,
  projectToScreen,
  unprojectFromCenter,
  wrapLongitude,
} from "./globe-math.js";
import { drawGlobePicture, drawSpace, getGlobeRadius } from "./globe-picture.js";
import {
  drawPaintedGlobe,
  hidePaintedGlobe,
  isPaintedGlobeComing,
  isPaintedGlobeReady,
} from "./painted-globe.js";
import {
  TRANSITION_END_SECONDS,
  getGlobeOpacity,
  getSinkSteps,
  getZoomScale,
  getZoomSlide,
  stepTimeline,
} from "./globe-transition.js";
import {
  addZoom,
  endZoomGlide,
  getZoom,
  isZoomGliding,
  resetZoom,
  stepZoom,
  stopZoom,
} from "./globe-zoom.js";
import { getPlaceSunTimes } from "../sky/sun.js";

// After a drag, the globe glides on at the speed of the last SPIN_MEASURE_SECONDS of the drag, and the speed falls by about
// two thirds in each SPIN_SLOW_DOWN_SECONDS, so it stops in about 2 seconds. A fast flick does not make it race: that is dizzy.
// A drag that stood still before the release does not glide.
const SPIN_MEASURE_SECONDS = 0.1;
const SPIN_SLOW_DOWN_SECONDS = 0.45;
const SPIN_MOST_DEGREES_PER_SECOND = 60;
const SPIN_STOP_DEGREES_PER_SECOND = 0.5;
// A key turns the globe in a glide too: two thirds of the way in each KEY_TURN_SECONDS.
const KEY_TURN_SECONDS = 0.16;
const KEY_TURN_STOP_DEGREES = 0.02;
// The longest time step of a turn, so a tab that was in the background does not jump.
const MAX_TURN_STEP_SECONDS = 0.1;
// The zoom ends when the ball is this big, in canvas pixels: about 4 times the whole Earth on a wide window, and more on a
// phone. Closer than that, the maps of the Earth get soft (4096 pixels around, see painted-globe.js).
const MOST_RADIUS = 540;
// On the way in, the globe waits at most this long for the facts of a new place (see drawFrame in
// frame-loop.js). Then the zoom starts also without them.
const WAIT_FOR_SCENE_MS = 1000;

// True on a first visit: no place saved in the browser, and an address with no test values. It opens
// on the globe, turned to the visitor's time zone, so the visitor can pick a place. The tools and the
// tests always have a value in the address, so they open on the scene.
function isFirstVisit() {
  if (window.location.search === "" && !hasSavedPlace()) {
    return true;
  }
  return false;
}

let isShown = getTestValue("globe") !== null || isFirstVisit();
// How far the middle of the view is east of the point under the sun, in degrees. The camera stays
// still against the sun, so the view turns with the page time (see getViewLongitude). A drag, the spin
// after it and Shift with the arrow keys add to it.
let degreesFromSun = 0;
// How far the visitor turned the view to the north, from the latitude that shows the place (getViewLatitude).
let tiltDegrees = 0;
// The longitude the next drawing puts in the middle of the view, or null: a new place, or the time
// zone on a first visit.
let aimLongitude = null;
// The place the turn is for. A new place turns the view back to it, so its dot shows.
let turnPlaceKey = "";
// The spin after a drag, in degrees per second to the east and to the north, or null.
let spin = null;
// The last moves of the drag: { ms, east, north }.
let dragMoves = [];
// The degrees that a turn with a key still has to go, or null.
let keyTurn = null;
// The canvas pixel that the zoom goes to, { x, y }: the land there stays there. null: the middle.
let zoomPointer = null;
// The time of the last step of a glide (null: no step yet).
let lastSpinMs = null;
// The way between the globe and the scene (see globe-transition.js), or null: { seconds, direction,
// latitude, longitude, waitEndMs, lastMs }. seconds is the point of the timeline, direction is 1 on the
// way in to the scene and -1 on the way out to the globe, latitude and longitude are the zoom point,
// waitEndMs is the latest time the way in waits at its start for the scene of the place (null when it
// does not wait), and lastMs is the time of the last step (null before the first frame).
let transition = null;
// The view of the last drawing, for the buttons of the cities (getGlobeSpot).
let lastView = null;

// How much of the screen picture is the globe now: 1 is only the globe, 0 only the scene, and a share
// between them while one fades over the other.
export function getGlobeShareOnScreen() {
  if (transition !== null) {
    return getGlobeOpacity(transition.seconds);
  }
  return isShown ? 1 : 0;
}

// True while the globe is the main picture on the screen: on the way in until the scene has faded in
// half way, and on the way out from the point where the globe has faded in half way.
export function isGlobeShown() {
  if (getGlobeShareOnScreen() >= 0.5) {
    return true;
  }
  return false;
}

// True when the visitor picked the Globe view. It changes at the press, before the way to the
// picked view has run.
export function isGlobeChosen() {
  return isShown;
}

// While the globe shows, a drag with a finger turns the globe instead of moving the page (see globe.css).
function showGlobeClass() {
  document.documentElement.classList.toggle("globe-shown", isGlobeShown());
}

// The visitor's pick. ?globe in the address follows, so a reload keeps it.
function pickGlobe(shown) {
  isShown = shown;
  if (shown) {
    setTestValue("globe", "");
  } else if (getTestValue("globe") !== null) {
    setTestValue("globe", null);
  }
}

// The round globe button (see ui/globe-button.js), the key G and the scenes of the menu: show the globe or the scene.
// The way out rises from the scene and zooms out of the place (riseToGlobe). The way in zooms into
// the place, or into the middle of the view when the place is on the far side (zoomGlobeTo). A press
// while a way runs turns it back from where it is.
export function setGlobeShown(shown) {
  if (shown === isShown) {
    return;
  }
  if (shown) {
    riseToGlobe();
    return;
  }
  const point = getZoomPointForPlace();
  zoomGlobeTo(point.latitude, point.longitude);
}

function stopTurning() {
  spin = null;
  keyTurn = null;
  stopZoom();
}

// A pointer takes hold of the globe (see ui/globe-drag.js): it stops.
export function holdGlobe() {
  stopTurning();
  dragMoves = [];
}

// The pointer lets go: the globe glides on, unless the visitor asked for less motion. ms: the time of the event itself. A busy
// page handles it late, and then the clock of now would say that the hand stood still.
export function releaseGlobe(ms) {
  const moves = dragMoves.filter((move) => ms - move.ms < SPIN_MEASURE_SECONDS * 1000);
  if (prefersLessMotion() || moves.length === 0) {
    return;
  }
  const getSpeed = (way) => moves.reduce((sum, move) => sum + move[way], 0) / SPIN_MEASURE_SECONDS;
  const [east, north] = [getSpeed("east"), getSpeed("north")];
  const slower = Math.min(1, SPIN_MOST_DEGREES_PER_SECOND / getZoom() / Math.hypot(east, north));
  spin = { east: east * slower, north: north * slower };
}

// Turns the globe by a drag between 2 points of the page, { x, y }. The land follows the pointer, so a drag to the
// right shows more of the west. ms: the time of the event.
export function dragGlobe(from, to, ms) {
  const move = getDragTurn(toCanvasPoint(from), toCanvasPoint(to), getViewNow());
  moveView(move.east, move.north);
  dragMoves = [...dragMoves, { ...move, ms }].filter(
    (old) => ms - old.ms < SPIN_MEASURE_SECONDS * 1000,
  );
}

// Moves the middle of the view this many degrees to the east and to the north.
function moveView(degreesEast, degreesNorth) {
  degreesFromSun = wrapLongitude(degreesFromSun + degreesEast);
  // The tilt stops at a pole, so a turn back moves the globe at once.
  const placeTilt = getViewLatitude(place.latitude);
  const tilt = tiltDegrees + degreesNorth;
  tiltDegrees = Math.min(90 - placeTilt, Math.max(-90 - placeTilt, tilt));
}

// Brings the globe nearer, or with less than 0 farther away: 1 is twice as big. pagePoint, { x, y }: the land under it stays
// under it, null for the middle of the globe. It glides there, unless the visitor asked for less motion.
export function zoomGlobe(doublings, pagePoint) {
  if (transition !== null) {
    return;
  }
  spin = null;
  keyTurn = null;
  addZoom(doublings, MOST_RADIUS / getGlobeRadius());
  zoomPointer = pagePoint === null ? null : toCanvasPoint(pagePoint);
  if (prefersLessMotion()) {
    moveZoom(endZoomGlide);
  }
}

// Two fingers on the globe (see ui/globe-zoom-input.js): the land follows the point between them, and the globe gets bigger
// as they spread.
export function pinchGlobe(doublings, from, to) {
  if (transition !== null) {
    return;
  }
  const turn = getDragTurn(toCanvasPoint(from), toCanvasPoint(to), getViewNow());
  moveView(turn.east, turn.north);
  addZoom(doublings, MOST_RADIUS / getGlobeRadius());
  zoomPointer = toCanvasPoint(to);
  moveZoom(endZoomGlide);
}

// changeZoom moves the zoom. The view turns with it, so the land under the pointer stays there.
function moveZoom(changeZoom) {
  const before = getViewNow();
  changeZoom();
  if (zoomPointer === null) {
    return;
  }
  const turn = getZoomTurn(zoomPointer, before, getGlobeRadius() * getZoom());
  moveView(turn.east, turn.north);
}

// A turn with a key (see menu.js), a smaller one when the globe is near. More presses add up to one glide.
export function turnViewBy(wantedEast, wantedNorth) {
  const [degreesEast, degreesNorth] = [wantedEast / getZoom(), wantedNorth / getZoom()];
  spin = null;
  if (prefersLessMotion()) {
    moveView(degreesEast, degreesNorth);
    return;
  }
  keyTurn = {
    east: (keyTurn?.east ?? 0) + degreesEast,
    north: (keyTurn?.north ?? 0) + degreesNorth,
  };
}

function getPlaceKey() {
  return place.latitude + " " + place.longitude;
}

// On a first visit the place is not known yet, so the globe turns to the visitor's time zone: the
// longitude where the sun is highest at 12:00 of that zone, 15 degrees for each hour away from UTC.
function turnToTimeZone() {
  turnPlaceKey = getPlaceKey();
  aimLongitude = -new Date().getTimezoneOffset() / 4;
}

// Turns the view to the shown place (see getViewLatitude), and a spin stops. A jump in time (Now, a time of day) calls it too, so a jump to
// the night does not leave the place on the far side. An hour step does not: there the land moves.
export function turnToPlace() {
  turnPlaceKey = getPlaceKey();
  aimLongitude = place.longitude;
  tiltDegrees = 0;
  stopTurning();
  // From near, the place would be far above the top of the window.
  resetZoom();
}

// A new place turns the view back to it, so its dot shows.
function turnToNewPlace() {
  if (getPlaceKey() !== turnPlaceKey) {
    turnToPlace();
  }
}

// Zooms into a point of the Earth, and the scene fades in there. Every way into a place from the globe
// uses it (see globe-transition.js). pickPlace runs at once, so the title shows the new place and
// the dot moves to it while the globe stands still. The way in waits at its start until the scene of
// the place is drawn once (see drawFrame in frame-loop.js). With less motion (prefers-reduced-motion), or
// when the globe does not show (the browser can give the location after the visitor left the globe),
// the scene shows at once.
export function zoomGlobeTo(latitude, longitude, pickPlace = () => {}) {
  stopTurning();
  // The way that runs already goes on from where it is, and the way out turns back in. The zoom keeps its point, so nothing
  // jumps, and the scene of the new place fades in at its end.
  if (transition !== null) {
    const oldPlaceKey = getPlaceKey();
    pickGlobe(false);
    transition.direction = 1;
    pickPlaceKeepingView(pickPlace);
    if (getPlaceKey() !== oldPlaceKey && getGlobeOpacity(transition.seconds) === 1) {
      transition.waitEndMs = performance.now() + WAIT_FOR_SCENE_MS;
    }
    return;
  }
  if (prefersLessMotion() || !isGlobeShown()) {
    pickPlace();
    pickGlobe(false);
    resetZoom();
    showGlobeClass();
    return;
  }
  turnToNewPlace();
  pickGlobe(false);
  pickPlaceKeepingView(pickPlace);
  transition = {
    seconds: 0,
    direction: 1,
    latitude,
    longitude,
    waitEndMs: performance.now() + WAIT_FOR_SCENE_MS,
    lastMs: null,
  };
}

// The way out of the scene: the camera rises to the sky, the globe fades in, zoomed into the place,
// and it zooms out. The view turns to the place first, so the zoom ends on the globe with the place in
// view. With less motion, the globe is picked at once.
function riseToGlobe() {
  stopTurning();
  pickGlobe(true);
  if (transition !== null) {
    transition.direction = -1;
    transition.waitEndMs = null;
    return;
  }
  if (prefersLessMotion()) {
    showGlobeClass();
    return;
  }
  turnToPlace();
  transition = {
    seconds: TRANSITION_END_SECONDS,
    direction: -1,
    latitude: place.latitude,
    longitude: place.longitude,
    waitEndMs: null,
    lastMs: null,
  };
}

// The point that key G zooms into: the shown place, or the middle of the view when the place is on
// the far side of the Earth (a zoom into a point the viewer cannot see would look wrong).
function getZoomPointForPlace() {
  if (lastView === null || projectToScreen(place.latitude, place.longitude, lastView).isFront) {
    return { latitude: place.latitude, longitude: place.longitude };
  }
  return { latitude: lastView.centerLatitude, longitude: lastView.centerLongitude };
}

// Runs pickPlace, which picks the place of the way in, and keeps the view where it is, so the globe
// does not jump or turn to the new place. The middle of the view follows the place (see getView), so
// the tilt takes up the change. The sun point comes from the solar noon of the place, so it can move
// a little with the place: the turn from the sun takes that up.
function pickPlaceKeepingView(pickPlace) {
  const now = getPageTime();
  const centerLatitude = getViewLatitude(place.latitude) + tiltDegrees;
  const centerLongitude = getViewLongitude(getRoundedSunPoint(now), degreesFromSun);
  pickPlace();
  tiltDegrees = centerLatitude - getViewLatitude(place.latitude);
  degreesFromSun = wrapLongitude(centerLongitude - getRoundedSunPoint(now).longitude);
  turnPlaceKey = getPlaceKey();
}

// True while the way in waits at its start, on the still globe, for the scene of the new place (see
// drawFrame in frame-loop.js).
export function isGlobeWaitingForScene() {
  if (transition !== null && transition.waitEndMs !== null) {
    return true;
  }
  return false;
}

// True when the way in has waited WAIT_FOR_SCENE_MS: then it starts also without the facts of the place.
export function isGlobeWaitOver() {
  if (performance.now() >= transition.waitEndMs) {
    return true;
  }
  return false;
}

// The scene of the new place is drawn once: the zoom starts. Its first step counts from now, not from
// before that long drawing, so the zoom does not jump.
export function startGlobeZoom() {
  transition.waitEndMs = null;
  transition.lastMs = performance.now();
}

// Moves the way between the globe and the scene for this frame (see drawFrame in frame-loop.js). While the
// way in waits for the scene, it stays at its start. With less motion, it jumps to its end. The
// class for the styles follows the picture (showGlobeClass).
export function updateGlobeTransition() {
  if (transition === null) {
    return;
  }
  if (transition.waitEndMs !== null) {
    showGlobeClass();
    return;
  }
  const nowMs = performance.now();
  if (prefersLessMotion()) {
    transition.seconds = transition.direction > 0 ? TRANSITION_END_SECONDS : 0;
  } else {
    const elapsedSeconds = transition.lastMs === null ? 0 : (nowMs - transition.lastMs) / 1000;
    transition.seconds = stepTimeline(transition.seconds, transition.direction, elapsedSeconds);
  }
  transition.lastMs = nowMs;
  const isAtEnd =
    transition.direction > 0
      ? transition.seconds >= TRANSITION_END_SECONDS
      : transition.seconds <= 0;
  if (isAtEnd) {
    if (transition.direction > 0) {
      resetZoom();
    }
    transition = null;
  }
  showGlobeClass();
}

// The screenshot tool holds the way in at this point of its timeline, zoomed into the shown place (see
// tools/screenshots/after-load.js). The real seconds are frozen there, so it stays.
export function holdGlobeTransitionAt(seconds) {
  turnToPlace();
  transition = {
    seconds: seconds,
    direction: 1,
    latitude: place.latitude,
    longitude: place.longitude,
    waitEndMs: null,
    lastMs: null,
  };
}

// True while the globe zooms in or out, on the way between the globe and the scene, and while the way
// in waits at its start.
export function isGlobeZooming() {
  return transition !== null;
}

// How many grid steps the camera of the scene looks above the normal view now: more than 0 only on the
// way between the globe and the scene.
export function getCameraTiltSteps() {
  if (transition === null) {
    return 0;
  }
  return getSinkSteps(transition.seconds);
}

// True while the view moves on its own fast enough to need more frames: the way between the globe and
// the scene, a spin or a zoom.
export function isGlobeMoving() {
  if (transition !== null || spin !== null || keyTurn !== null || isZoomGliding()) {
    return true;
  }
  return false;
}

// The glide after a drag or a key, and of the zoom. It moves the view on top of the turn with the time. It runs
// on performance.now, which the screenshot tool freezes, so there the globe stands still.
function glide() {
  const now = performance.now();
  const seconds =
    lastSpinMs === null ? 0 : Math.min(MAX_TURN_STEP_SECONDS, (now - lastSpinMs) / 1000);
  lastSpinMs = now;
  if (spin !== null) {
    moveView(spin.east * seconds, spin.north * seconds);
    const slower = Math.exp(-seconds / SPIN_SLOW_DOWN_SECONDS);
    spin = { east: spin.east * slower, north: spin.north * slower };
    if (Math.hypot(spin.east, spin.north) < SPIN_STOP_DEGREES_PER_SECOND / getZoom()) {
      spin = null;
    }
  }
  if (keyTurn !== null) {
    const isNear = Math.hypot(keyTurn.east, keyTurn.north) < KEY_TURN_STOP_DEGREES;
    const share = isNear ? 1 : 1 - Math.exp(-seconds / KEY_TURN_SECONDS);
    const step = { east: keyTurn.east * share, north: keyTurn.north * share };
    moveView(step.east, step.north);
    keyTurn = isNear ? null : { east: keyTurn.east - step.east, north: keyTurn.north - step.north };
  }
  if (isZoomGliding() && transition === null) {
    moveZoom(() => stepZoom(seconds));
  }
}

// The view while it zooms: the zoom point slides to the middle of the canvas, and the disc grows
// around it (see globe-transition.js).
function getZoomedView(view, seconds) {
  const slide = getZoomSlide(seconds);
  // The view is as near already as the visitor brought it. The end is the same from each start.
  const scale = getZoomScale(seconds, getZoom()) / getZoom();
  const spot = projectToScreen(transition.latitude, transition.longitude, view);
  const spotX = spot.x + (view.centerX - spot.x) * slide;
  const spotY = spot.y + (view.centerY - spot.y) * slide;
  return {
    ...view,
    radius: view.radius * scale,
    centerX: spotX - (spot.x - view.centerX) * scale,
    centerY: spotY - (spot.y - view.centerY) * scale,
  };
}

// The view for the sun point: still against the sun, turned by the drag, and zoomed on the way between
// the globe and the scene. A new place turns the view back to it, but not while the way runs: the way
// in picks the place at its start, and keeps the view (see pickPlaceKeepingView).
function getView(sunPoint) {
  if (transition === null) {
    turnToNewPlace();
  }
  if (aimLongitude !== null) {
    degreesFromSun = wrapLongitude(aimLongitude - sunPoint.longitude);
    aimLongitude = null;
  }
  const view = getStillView(sunPoint);
  if (transition === null) {
    return view;
  }
  return getZoomedView(view, transition.seconds);
}

// The view without the way between the globe and the scene.
function getStillView(sunPoint) {
  return {
    centerLatitude: getViewLatitude(place.latitude) + tiltDegrees,
    centerLongitude: getViewLongitude(sunPoint, degreesFromSun),
    radius: getGlobeRadius() * getZoom(),
    centerX: canvas.width / 2,
    centerY: canvas.height / 2,
  };
}

function getViewNow() {
  return getStillView(getRoundedSunPoint(getPageTime()));
}

// The canvas covers the window, so a window with another shape than the canvas shows only its middle.
function toPagePoint({ x, y }) {
  const scale = getCoverScale();
  return {
    x: (window.innerWidth - canvas.width * scale) / 2 + x * scale,
    y: (window.innerHeight - canvas.height * scale) / 2 + y * scale,
  };
}

function toCanvasPoint({ x, y }) {
  const scale = getCoverScale();
  return {
    x: canvas.width / 2 + (x - window.innerWidth / 2) / scale,
    y: canvas.height / 2 + (y - window.innerHeight / 2) / scale,
  };
}

// The ball on the page in CSS pixels, { x, y, radius }, without the way between the globe and the scene.
export function getGlobeBall() {
  return {
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
    radius: getGlobeRadius() * getZoom() * getCoverScale(),
  };
}

// Where a point of the Earth shows on the page, in CSS pixels from the top left of the window:
// { x, y, isFront, toViewer }, for the view of the last drawing (see ui/globe-city-buttons.js).
export function getGlobeSpot(latitude, longitude) {
  if (lastView === null) {
    return { x: 0, y: 0, isFront: false, toViewer: -1 };
  }
  const spot = projectToScreen(latitude, longitude, lastView);
  return { ...toPagePoint(spot), isFront: spot.isFront, toViewer: spot.toViewer };
}

// The point of the Earth under a point of the page, { latitude, longitude, toViewer }, or null beside the ball.
export function getGlobePoint(pagePoint) {
  const { x, y } = toCanvasPoint(pagePoint);
  const point = lastView === null ? null : unprojectFromCenter(x, y, lastView);
  if (point === null) {
    return null;
  }
  const { latitude, longitude, toViewer } = point;
  return { latitude, longitude: wrapLongitude(lastView.centerLongitude + longitude), toViewer };
}

// The sun point for the page time now, rounded, so at the real speed most frames show the same
// picture: the sun point moves 0.02 degrees in 5 seconds, a step nobody sees. The view follows the sun point, so it turns in
// the same steps.
function getRoundedSunPoint(now) {
  const sunTimes = getPlaceSunTimes(now);
  const exactSunPoint = getSunPoint(
    place.longitude,
    getCurrentHour(now),
    sunTimes.solarNoon,
    sunTimes.declination,
  );
  return {
    latitude: Math.round(exactSunPoint.latitude * 100) / 100,
    longitude: Math.round(exactSunPoint.longitude * 50) / 50,
  };
}

// Draws the globe for the page time now: the painted one, or without a graphics card the coarse one on the screen canvas.
// An opacity below 1 draws it partly see-through over the scene, on the way between the globe and the scene. Gives the canvas
// of the painted globe when it shows over the scene, else null.
export function drawGlobe(now, opacity = 1) {
  glide();
  const sunPoint = getRoundedSunPoint(now);
  const view = getView(sunPoint);
  lastView = view;
  if (isPaintedGlobeReady()) {
    return drawPaintedGlobe(now, view, sunPoint, opacity);
  }
  hidePaintedGlobe();
  if (isPaintedGlobeComing()) {
    drawSpace(opacity);
  } else {
    drawGlobePicture(view, sunPoint, opacity);
  }
  return null;
}

if (isFirstVisit()) {
  turnToTimeZone();
}
showGlobeClass();
