// The Earth turns by itself, to the east as the real one does, but one turn takes 10 minutes. It waits while someone does something, and
// goes on softly some seconds later. The idea and the speed come from Watched (github.com/dev-Armaan/satellites), the code is our own.
const DEGREES_PER_SECOND = 0.6;
const WAIT_MS = 5000;
const SOFT_START_MS = 2500;
// So slow a turn looks as smooth with 30 pictures a second, and costs half.
const FRAME_MS = 1000 / 30;
const CHECK_MS = 1000;
// It turns only while the whole Earth shows, and slower on the way in. In parts of the height of the whole Earth.
const STILL = 0.55;
const FULL = 0.95;

const smooth = (share) => share * share * (3 - 2 * share);

// mayTurn: false while someone reads, types or asked for less motion.
export function createTurn(globe, mayTurn) {
  const { view } = globe;
  let busyAtMs = performance.now();
  let share = 0;
  let timer = 0;
  let lastMs = 0;
  let seen = { ...view };

  // Someone does something: the Earth stands still at once.
  function wait() {
    busyAtMs = performance.now();
    share = 0;
  }

  function getSpeed() {
    const height = (view.distance - 1) / (globe.getHomeDistance() - 1);
    const wholeness = Math.min(1, Math.max(0, (height - STILL) / (FULL - STILL)));
    return DEGREES_PER_SECOND * smooth(wholeness);
  }

  const isTime = () =>
    performance.now() - busyAtMs > WAIT_MS && !document.hidden && mayTurn() && getSpeed() > 0;

  globe.onFrame((nowMs) => {
    // A drag, a zoom or a flight moved the globe.
    if (["latitude", "longitude", "distance"].some((key) => view[key] !== seen[key])) {
      wait();
    }
    if (isTime()) {
      const ms = Math.min(100, nowMs - lastMs);
      share = Math.min(1, share + ms / SOFT_START_MS);
      globe.moveTo({ longitude: view.longitude - (getSpeed() * smooth(share) * ms) / 1000 });
      globe.placeCamera();
      clearTimeout(timer);
      timer = setTimeout(globe.requestDraw, FRAME_MS);
    } else {
      share = 0;
    }
    lastMs = nowMs;
    seen = { ...view };
  });
  setInterval(() => share === 0 && isTime() && globe.requestDraw(), CHECK_MS);

  return { wait, isTurning: () => share > 0 };
}
