// How near the camera of the globe is, apart from the flight into a place (see globe-transition.js). It counts in doublings:
// each one more makes the ball 2 times as big. 0 is the whole Earth. The zoom glides to the point the visitor asked for.

// Two thirds of the way in each GLIDE_SECONDS.
const GLIDE_SECONDS = 0.13;
const CLOSE_ENOUGH = 0.002;

let doublings = 0;
let goal = 0;
// How far the zoom goes in this window.
let most = Infinity;

// How many times as big as the whole Earth on the screen.
export function getZoom() {
  return 2 ** doublings;
}

export function isZoomGliding() {
  return doublings !== goal;
}

// True when the globe stands still as near as it goes.
export function isZoomAtMost() {
  return doublings === most && goal === most;
}

// mostZoom: the nearest, how many times as big as the whole Earth.
export function addZoom(more, mostZoom) {
  most = Math.max(0, Math.log2(mostZoom));
  goal = Math.min(most, Math.max(0, goal + more));
}

// The rest of the glide at once.
export function endZoomGlide() {
  doublings = goal;
}

// The globe stays where it is now.
export function stopZoom() {
  goal = doublings;
}

// The whole Earth again, at once.
export function resetZoom() {
  doublings = 0;
  goal = 0;
}

// One step of the glide, for this many real seconds.
export function stepZoom(seconds) {
  const left = goal - doublings;
  if (Math.abs(left) < CLOSE_ENOUGH) {
    doublings = goal;
    return;
  }
  doublings += left * (1 - Math.exp(-seconds / GLIDE_SECONDS));
}
