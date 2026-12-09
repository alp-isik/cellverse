// The hot-air balloons of Cappadocia. They fly over the rock chimneys at sunrise, like the real
// flights, and only in calm, dry weather with few clouds. Each balloon rises from behind the land,
// floats slowly with the wind, and comes down behind the land again. They are drawn in the sky layer,
// so the land stays in front of them.
// The size follows the scale of the scene (see sizes.js): a balloon is about 25 m tall and stands
// over the far land, so a far one is small and a near one is bigger and higher on the screen.

import { FINE_PIXEL, WIDTH, ctx, toFinePixel } from "../drawing/canvas.js";
import { mixColors, tintColors } from "../drawing/colors.js";
import { pseudoRandom } from "../drawing/math.js";
import { getStepsPerMeter, metersToSteps } from "../drawing/sizes.js";
import { getHoursFromNoon } from "../sky/sun.js";
import { getWeatherLook } from "../weather/weather.js";
import { getWindSpeed } from "../weather/wind.js";
import { isLandmarkShown } from "./skyline.js";

const BALLOON_COUNT = 16;
const BALLOON_HEIGHT_METERS = 25;
const BALLOON_WIDTH_METERS = 18;
// The balloons stand over the far land, between these 2 ground lines. The far one is near the
// horizon, so its balloons are small.
const FARTHEST_GROUND_Y = 101.5;
const NEAREST_GROUND_Y = 105;
// How high they fly on the screen: the y of the basket. A far balloon flies lower on the screen,
// closer to the horizon, and a near one higher. Each one gets a bit of FLIGHT_Y_SPREAD more.
const FARTHEST_FLIGHT_Y = 62;
const NEAREST_FLIGHT_Y = 36;
const FLIGHT_Y_SPREAD = 16;

// The flights, in hours from sunrise: the first balloons go up a little before sunrise, and all are
// down again about 1.5 hours after it.
const FIRST_START_HOURS = -0.3;
const START_SPREAD_HOURS = 0.4;
const SHORTEST_FLIGHT_HOURS = 1;
const FLIGHT_SPREAD_HOURS = 0.3;
// How long a balloon takes to rise to its height, and to come down again.
const RISE_HOURS = 0.2;
const LANDING_HOURS = 0.25;

// They fly only in a wind of this many km/h or less, with this much cloud cover or less, and with no
// rain, snow, fog or thunder.
const MOST_FLIGHT_WIND_SPEED = 15;
const MOST_FLIGHT_CLOUD_COVER = 0.5;

// How far a balloon drifts in one hour, in grid steps, at 1 step per meter. A near one drifts faster
// across the screen than a far one.
const DRIFT_STEPS_PER_HOUR = 70;

// The envelope colors: each balloon has 2 colors in stripes.
const BALLOON_COLOR_PAIRS = [
  ["#e8402e", "#f6c74a"],
  ["#2f6fc4", "#f2f0e8"],
  ["#e8732e", "#3f9a5a"],
  ["#8a4cc0", "#f6c74a"],
  ["#d83a6a", "#f2f0e8"],
  ["#2aa6b8", "#f6a03a"],
  ["#f2f0e8", "#e8402e"],
  ["#3a4fa8", "#e8402e"],
];
const ROPE_COLOR = "#4a3a30";
const BASKET_COLOR = "#8a5a32";
const FLAME_COLOR = "#ffc24a";
// The colors for the lit side and the side in the shade.
const LIGHT = "#fff6e0";
const SHADE = "#141824";
// How many stripes show on the side that faces us.
const STRIPE_COUNT = 6;
// How often the burner is on: a share of the half seconds.
const BURNER_SHARE = 0.15;

// The pictures of the balloons, made once each, as rows of letters: a and b the 2 colors, A and B
// their lit side, x and y their shade, r a rope, k the basket.
const balloonPictures = new Map();

// True when the balloons fly now: in Cappadocia, in the hours around sunrise, in calm and dry weather.
function areBalloonsFlying(hoursFromSunrise) {
  if (!isLandmarkShown("Rock Chimneys")) {
    return false;
  }
  const lastLandingHours = FIRST_START_HOURS + START_SPREAD_HOURS + SHORTEST_FLIGHT_HOURS + FLIGHT_SPREAD_HOURS;
  if (hoursFromSunrise < FIRST_START_HOURS || hoursFromSunrise > lastLandingHours) {
    return false;
  }
  const look = getWeatherLook();
  if (look.rain > 0 || look.snow > 0 || look.fog > 0 || look.thunder) {
    return false;
  }
  if (look.cloudCover > MOST_FLIGHT_CLOUD_COVER || getWindSpeed() > MOST_FLIGHT_WIND_SPEED) {
    return false;
  }
  return true;
}

// The picture of a balloon with an envelope of width x height fine pixels.
function makeBalloonPicture(width, height) {
  const rows = [];
  const center = width / 2;
  // The envelope is widest a bit above its middle, round on top, and narrows to its mouth.
  const widestShare = 0.45;
  const mouthHalf = Math.max(1, width * 0.15);
  for (let row = 0; row < height; row++) {
    const share = (row + 0.5) / height;
    let half;
    if (share < widestShare) {
      half = center * Math.sqrt(1 - ((widestShare - share) / widestShare) ** 2);
    } else {
      half = center - (center - mouthHalf) * ((share - widestShare) / (1 - widestShare)) ** 1.3;
    }
    let cells = "";
    for (let column = 0; column < width; column++) {
      const offset = (column + 0.5 - center) / half;
      if (Math.abs(offset) > 1) {
        cells += ".";
        continue;
      }
      // The stripes curve like on a ball: the angle around the envelope picks the stripe.
      const angle = Math.asin(offset) + Math.PI / 2;
      const stripe = Math.floor((angle / Math.PI) * STRIPE_COUNT) % 2;
      let letter = stripe === 0 ? "a" : "b";
      if (offset < -0.5) {
        letter = letter.toUpperCase();
      } else if (offset > 0.45) {
        letter = stripe === 0 ? "x" : "y";
      }
      cells += letter;
    }
    rows.push(cells);
  }
  // The ropes from the mouth down to the basket, then the basket.
  const basketWidth = Math.max(2, Math.round(width * 0.22));
  const basketLeft = Math.round(center - basketWidth / 2);
  const ropeRows = Math.max(1, Math.round(height * 0.12));
  for (let row = 0; row < ropeRows; row++) {
    const cells = Array(width).fill(".");
    cells[basketLeft] = "r";
    cells[basketLeft + basketWidth - 1] = "r";
    rows.push(cells.join(""));
  }
  const basketRows = Math.max(1, Math.round(height * 0.1));
  for (let row = 0; row < basketRows; row++) {
    const cells = Array(width).fill(".");
    cells.fill("k", basketLeft, basketLeft + basketWidth);
    rows.push(cells.join(""));
  }
  return rows;
}

// The y a balloon flies at over this ground line, before its own spread.
function getFlightY(groundY) {
  const nearShare = (groundY - FARTHEST_GROUND_Y) / (NEAREST_GROUND_Y - FARTHEST_GROUND_Y);
  return FARTHEST_FLIGHT_Y + nearShare * (NEAREST_FLIGHT_Y - FARTHEST_FLIGHT_Y);
}

// One balloon's flight: where it stands, when it flies, how high, and its colors.
function getBalloon(index) {
  const groundY = FARTHEST_GROUND_Y + pseudoRandom(index, 201) * (NEAREST_GROUND_Y - FARTHEST_GROUND_Y);
  const width = Math.max(4, Math.round(metersToSteps(BALLOON_WIDTH_METERS, groundY) / FINE_PIXEL));
  const height = Math.max(5, Math.round(metersToSteps(BALLOON_HEIGHT_METERS, groundY) / FINE_PIXEL));
  const key = width + " " + height;
  if (!balloonPictures.has(key)) {
    balloonPictures.set(key, makeBalloonPicture(width, height));
  }
  const startHours = FIRST_START_HOURS + pseudoRandom(index, 202) * START_SPREAD_HOURS;
  return {
    index: index,
    groundY: groundY,
    picture: balloonPictures.get(key),
    envelopeHeight: height,
    startX: -20 + pseudoRandom(index, 203) * (WIDTH + 20),
    startHours: startHours,
    endHours: startHours + SHORTEST_FLIGHT_HOURS + pseudoRandom(index, 204) * FLIGHT_SPREAD_HOURS,
    flightY: getFlightY(groundY) - pseudoRandom(index, 205) * FLIGHT_Y_SPREAD,
    colors: BALLOON_COLOR_PAIRS[Math.floor(pseudoRandom(index, 206) * BALLOON_COLOR_PAIRS.length)],
  };
}

// The balloons, made once, from the farthest to the nearest, so the near ones are drawn in front.
const balloons = [];
for (let index = 0; index < BALLOON_COUNT; index++) {
  balloons.push(getBalloon(index));
}
balloons.sort((first, second) => first.groundY - second.groundY);

// How high a balloon is now, as a share of its flight height: it rises after its start, floats up
// and down a little, and comes down before its end. 0 is on the ground, behind the land.
function getHeightShare(balloon, hoursFromSunrise) {
  const hoursFlown = hoursFromSunrise - balloon.startHours;
  const hoursLeft = balloon.endHours - hoursFromSunrise;
  if (hoursFlown <= 0 || hoursLeft <= 0) {
    return 0;
  }
  const riseShare = Math.min(1, hoursFlown / RISE_HOURS, hoursLeft / LANDING_HOURS);
  // A smooth start and stop, so it does not jump.
  const smoothShare = riseShare * riseShare * (3 - 2 * riseShare);
  const float = 1 + 0.06 * Math.sin(hoursFlown * 9 + balloon.index);
  return smoothShare * float;
}

// The palette of a balloon in the light of the sky now.
function getBalloonPalette(colors, skyColors) {
  const tinted = tintColors(
    { a: colors[0], b: colors[1], rope: ROPE_COLOR, basket: BASKET_COLOR },
    skyColors.tint,
    skyColors.tintAmount,
  );
  return {
    a: tinted.a,
    b: tinted.b,
    A: mixColors(tinted.a, LIGHT, 0.25),
    B: mixColors(tinted.b, LIGHT, 0.25),
    x: mixColors(tinted.a, SHADE, 0.25),
    y: mixColors(tinted.b, SHADE, 0.25),
    r: tinted.rope,
    k: tinted.basket,
  };
}

// Draws a picture of letters with its top left corner at left, top. Cells of the same letter side by
// side are drawn as one box, so it draws fast.
function drawLetterPicture(rows, palette, left, top) {
  rows.forEach((cells, row) => {
    let column = 0;
    while (column < cells.length) {
      const letter = cells[column];
      let end = column + 1;
      while (end < cells.length && cells[end] === letter) {
        end++;
      }
      const color = palette[letter];
      if (color !== undefined) {
        ctx.fillStyle = color;
        ctx.fillRect(left + column * FINE_PIXEL, top + row * FINE_PIXEL, (end - column) * FINE_PIXEL, FINE_PIXEL);
      }
      column = end;
    }
  });
}

// Draws the balloons in the sky layer. sky holds the hour, the sun times and the sky colors (see
// main.js). time is the animation clock, for the burner.
export function drawBalloons(sky, time) {
  const hoursFromSunrise = getHoursFromNoon(sky.hour, sky.sunTimes) + sky.sunTimes.halfDayHours;
  if (!areBalloonsFlying(hoursFromSunrise)) {
    return;
  }
  for (const balloon of balloons) {
    const heightShare = getHeightShare(balloon, hoursFromSunrise);
    if (heightShare <= 0) {
      continue;
    }
    const stepsPerMeter = getStepsPerMeter(balloon.groundY);
    const hoursFlown = hoursFromSunrise - balloon.startHours;
    const x = toFinePixel(balloon.startX + hoursFlown * DRIFT_STEPS_PER_HOUR * stepsPerMeter);
    const bottomY = balloon.groundY - (balloon.groundY - balloon.flightY) * heightShare;
    const top = toFinePixel(bottomY - balloon.picture.length * FINE_PIXEL);
    drawLetterPicture(balloon.picture, getBalloonPalette(balloon.colors, sky.skyColors), x, top);
    // Now and then the burner flares in the mouth of the envelope.
    if (pseudoRandom(balloon.index, Math.floor(time * 2)) < BURNER_SHARE) {
      const width = balloon.picture[0].length;
      ctx.fillStyle = FLAME_COLOR;
      ctx.fillRect(x + Math.floor(width / 2) * FINE_PIXEL, top + balloon.envelopeHeight * FINE_PIXEL, FINE_PIXEL, FINE_PIXEL);
    }
  }
}
