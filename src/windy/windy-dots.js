// The dots of the webcams of Windy, for the part of the globe in the window. They come when the view rests, and only from near. Each
// rest adds the new ones as dots of their own, that give way to all dots before them, so nothing that shows already moves.
import { createCameras } from "../cameras/cameras.js";
import { createCrowd } from "../globe/dots/dot-gaps.js";
import { chooseInParts, findPart } from "../globe/dots/dot-parts.js";
import { joinPoints } from "../globe/sphere.js";
import { chooseBoxes } from "./boxes.js";

// Farther away none show. The Earth turns by itself only farther away than this.
export const FARTHEST = 3;
const REST_MS = 350;
// The hand of the visitor is still when the middle of the window moved less than this in that time.
const STILL_PIXELS = 8;
// So many points of the window, each way, say which boxes it shows.
const LOOKS = 12;
// The first ones go when somebody looked at so many places.
const MOST_PARTS = 24;
// Dots that lie farther away than this from all new ones take no room from them. On a ball of size 1.
const NEIGHBOR = 0.06;
const RETRY_MS = 60 * 1000;

// Of the points, those that lie close to one of the box around the new ones.
function keepNear(points, around) {
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  around.forEach((value, i) => {
    low[i % 3] = Math.min(low[i % 3], value - NEIGHBOR);
    high[i % 3] = Math.max(high[i % 3], value + NEIGHBOR);
  });
  const near = [];
  for (let i = 0; i < points.length; i += 3) {
    const isNear = [0, 1, 2].every((k) => points[i + k] >= low[k] && points[i + k] <= high[k]);
    if (isNear) {
      near.push(points[i], points[i + 1], points[i + 2]);
    }
  }
  return Float32Array.from(near);
}

// mayShow(): false in a camera, or while only live videos show. getPointsBefore(): the points of all other dots.
// addDots(cameras, inFront): as in createCameraDots() in ../globe/dots/camera-dots.js. onChange(): there are other webcams now.
export function createWindyDots(globe, windy, { mayShow, getPointsBefore, addDots, onChange }) {
  // { start, cameras, dots, before } of each rest. before: the points of our dots around them.
  let parts = [];
  let cameras = createCameras([]);
  let isShown = false;
  // What setVisible() heard last, for the dots that come after it.
  let isVisible = true;
  // What showSaved() heard last, for the dots that come after it.
  let saved = [() => false, []];
  let timer = null;
  let retry;
  let lookCount = 0;

  const isNear = () => globe.view.distance < FARTHEST;

  function countAll() {
    let start = 0;
    for (const part of parts) {
      part.start = start;
      start += part.cameras.all.length;
    }
    cameras = createCameras(parts.flatMap((part) => part.cameras.all));
    onChange();
  }

  // before: the points of our dots around the fresh ones. windyBefore: of all dots of Windy that came before them.
  function createPart(fresh, before, windyBefore) {
    const around = joinPoints(before, keepNear(windyBefore, fresh.points));
    const dots = addDots(fresh, createCrowd(around).now());
    dots.showSaved(...saved);
    dots.setOn(isShown);
    dots.setVisible(isVisible);
    return { cameras: fresh, dots, before };
  }

  function addPart(found) {
    const fresh = createCameras(found);
    const before = keepNear(getPointsBefore(), fresh.points);
    parts.push(createPart(fresh, before, cameras.points));
    for (const old of parts.slice(0, -MOST_PARTS)) {
      old.dots.remove();
    }
    parts = parts.slice(-MOST_PARTS);
    countAll();
  }

  // A list of ours came after them. Only the parts with new dots of ours around them are built again, so the others stand still.
  function giveWay() {
    const all = parts.length === 0 ? [] : getPointsBefore();
    let windyBefore = new Float32Array();
    let hasNews = false;
    parts = parts.map((part) => {
      const before = keepNear(all, part.cameras.points);
      const isSame = before.length === part.before.length;
      const next = isSame ? part : createPart(part.cameras, before, windyBefore);
      if (!isSame) {
        part.dots.remove();
        hasNews = true;
      }
      windyBefore = joinPoints(windyBefore, part.cameras.points);
      return next;
    });
    if (hasNews) {
      countAll();
    }
  }

  // The places under some points of the window.
  function getPlacesInView() {
    const { width, height } = globe.size;
    const places = [];
    for (let i = 0; i < LOOKS ** 2; i++) {
      const [x, y] = [((i % LOOKS) + 0.5) / LOOKS, (Math.floor(i / LOOKS) + 0.5) / LOOKS];
      places.push(globe.pick(x * width, y * height));
    }
    return places.filter((place) => place !== null);
  }

  async function look() {
    const mine = ++lookCount;
    const answers = await Promise.allSettled(chooseBoxes(getPlacesInView()).map(windy.askBox));
    if (mine !== lookCount) {
      return;
    }
    const all = answers.flatMap(({ value }) => value ?? []);
    const found = [...new Set(all)].filter(({ id }) => cameras.findByAddress(id) === null);
    if (found.length > 0) {
      addPart(found);
    }
    clearTimeout(retry);
    if (answers.some(({ status }) => status === "rejected")) {
      retry = setTimeout(globe.requestDraw, RETRY_MS);
    }
  }

  const isStill = (before) => {
    const now = globe.view;
    const most = STILL_PIXELS * globe.getDegreesPerPixel();
    const height = Math.abs(now.distance - before.distance) / (now.distance - 1);
    const moved =
      Math.abs(now.latitude - before.latitude) + Math.abs(now.longitude - before.longitude);
    return moved < most && height < 0.01;
  };

  function waitForRest() {
    const before = { ...globe.view };
    timer = setTimeout(() => {
      timer = null;
      if (document.hidden || !isNear() || !mayShow()) {
        return;
      }
      if (isStill(before)) {
        look();
      } else {
        waitForRest();
      }
    }, REST_MS);
  }

  function setShown(next) {
    if (next !== isShown) {
      isShown = next;
      parts.forEach(({ dots }) => dots.setOn(next));
      onChange();
    }
  }

  globe.onFrame(() => {
    setShown(isNear());
    if (timer === null && isNear() && mayShow()) {
      waitForRest();
    }
  });

  return {
    get cameras() {
      return cameras;
    },
    // True while some of them show, or show as soon as someone is near a dot of theirs.
    hasDots: () => isShown && parts.length > 0,
    giveWay,
    dots: {
      setVisible(next) {
        isVisible = next;
        parts.forEach(({ dots }) => dots.setVisible(next));
      },
      choose: (index, point) => chooseInParts(parts, index, point),
      showSaved(...next) {
        saved = next;
        parts.forEach(({ dots }) => dots.showSaved(...saved));
      },
      isShown(index) {
        const part = findPart(parts, index);
        return part.dots.isShown(part.index);
      },
      getGap(index) {
        const part = findPart(parts, index);
        return part.dots.getGap(part.index);
      },
    },
  };
}
