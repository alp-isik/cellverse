// The way between the Globe view and the scene, as one timeline in seconds: 0 is the still globe, and
// TRANSITION_END_SECONDS is the scene at rest. The way in plays it forward: the globe zooms into a
// point, near the end of the zoom the scene fades in over it, already tilted up at the sky, and the
// camera sinks down to the normal view. The sink starts with the fade, so the motion never stops
// between the zoom and the sink. The way out plays the same timeline backward: the camera rises to the
// sky, the globe fades in over it, and it zooms out. globe.js holds the transition that runs, and
// main.js draws it.

import { easeInOut } from "../drawing/math.js";

// The disc grows this many times in ZOOM_SECONDS, with an ease in (16 ** share²), so the view falls
// into the scene faster and faster.
const ZOOM_SCALE = 16;
const ZOOM_SECONDS = 1.5;
// The scene fades in over the last FADE_SECONDS of the zoom.
const FADE_SECONDS = 0.35;
const FADE_START_SECONDS = ZOOM_SECONDS - FADE_SECONDS;
// The scene fades in with the camera this many grid steps above the normal view (the horizon at screen
// y 152 in place of y 92), and it sinks down in SINK_SECONDS, with an ease in and out.
const SINK_START_STEPS = 60;
const SINK_SECONDS = 1.5;
export const TRANSITION_END_SECONDS = FADE_START_SECONDS + SINK_SECONDS;
// The longest step of the timeline in one frame. The first frame of a new place can take long, and
// the way goes on from where it was, not with a jump.
const MAX_STEP_SECONDS = 0.05;

// How far a part of the timeline is at this point, from 0 to 1.
function getPartShare(seconds, startSeconds, partSeconds) {
  return Math.min(1, Math.max(0, (seconds - startSeconds) / partSeconds));
}

// How many times its normal size the disc shows.
export function getZoomScale(seconds) {
  const share = getPartShare(seconds, 0, ZOOM_SECONDS);
  return ZOOM_SCALE ** (share * share);
}

// How far the zoom point has moved to the middle of the canvas, from 0 to 1, with an ease in and out.
export function getZoomSlide(seconds) {
  return easeInOut(getPartShare(seconds, 0, ZOOM_SECONDS));
}

// How much of the globe shows over the scene: 1 is only the globe, 0 only the scene.
export function getGlobeOpacity(seconds) {
  return 1 - easeInOut(getPartShare(seconds, FADE_START_SECONDS, FADE_SECONDS));
}

// True from the point where the scene starts to fade in: the scene of the new place must be ready.
export function isSceneOnTimeline(seconds) {
  if (seconds >= FADE_START_SECONDS) {
    return true;
  }
  return false;
}

// How many grid steps the camera looks above the normal view.
export function getSinkSteps(seconds) {
  return (
    SINK_START_STEPS * (1 - easeInOut(getPartShare(seconds, FADE_START_SECONDS, SINK_SECONDS)))
  );
}

// The next point of the timeline, after elapsedSeconds of real time. direction is 1 on the way in
// and -1 on the way out. It stays from 0 up to TRANSITION_END_SECONDS.
export function stepTimeline(seconds, direction, elapsedSeconds) {
  const step = Math.min(MAX_STEP_SECONDS, Math.max(0, elapsedSeconds));
  return Math.min(TRANSITION_END_SECONDS, Math.max(0, seconds + direction * step));
}
