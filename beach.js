// Draws an animated pixel-art beach on a small canvas.
// CSS scales the canvas up, so each canvas pixel becomes a big, sharp block.
// The colors, the sun and the moon follow the time of day.

const WIDTH = 320;
const HEIGHT = 180;
const HORIZON_Y = 100;
const SHORE_Y = 140;
const FRAMES_PER_SECOND = 12;

// The sun is up from SUNRISE_HOUR to SUNSET_HOUR. The moon is up the rest of the time.
const SUNRISE_HOUR = 5;
const SUNSET_HOUR = 21;

const SUN_RADIUS = 24;
const SUN_GLOW_RADIUS = 30;
const MOON_RADIUS = 10;
const MOON_COLOR = "#f2ecd8";
const MOON_SPOT_COLOR = "#d8d0b8";
const STAR_COLOR = "#fff4d6";

// One color set for each part of the day.
// silhouette is the color of the palm tree and the bird.
const COLORS = {
  dawn: {
    sky: ["#4a5a9c", "#6a6fae", "#8e7fb8", "#b48dba", "#d79bb4", "#f0aaa8", "#f9bf9f", "#fdd4a0"],
    sea: ["#b493b8", "#8d7fb0", "#6c6aa0", "#535790"],
    sun: "#fff0b0",
    sunGlow: "#ffe0a8",
    cloud: "#f7c4c0",
    cloudShadow: "#d79bb4",
    wave: "#d3b8d4",
    reflection: "#fff0c8",
    foam: "#fff6f2",
    wetSand: "#b58579",
    sand: "#e8b48e",
    sandDot: "#c99474",
    silhouette: "#3a2a45",
  },
  day: {
    sky: ["#2f6fd0", "#3a7cd8", "#4689de", "#5396e3", "#62a3e8", "#74b0ec", "#88bdef", "#9ecaf2"],
    sea: ["#3f8fd0", "#2f7cc0", "#2569ad", "#1d5898"],
    sun: "#fff6c8",
    sunGlow: "#d8eefc",
    cloud: "#ffffff",
    cloudShadow: "#d6e6f5",
    wave: "#7cc0ec",
    reflection: "#e8f6ff",
    foam: "#ffffff",
    wetSand: "#c9a27a",
    sand: "#f2d39b",
    sandDot: "#d9b680",
    silhouette: "#2b3a2a",
  },
  dusk: {
    sky: ["#2b1b4a", "#3d2260", "#5a2a6e", "#7f3370", "#a8426c", "#d05a63", "#ee7d5a", "#f9a65a"],
    sea: ["#7a4f8c", "#5b3f80", "#423572", "#2f2c63"],
    sun: "#ffd27a",
    sunGlow: "#fbb36a",
    cloud: "#c45c78",
    cloudShadow: "#8e3f6e",
    wave: "#9a78b5",
    reflection: "#ffcf8a",
    foam: "#f6e6ef",
    wetSand: "#a8675e",
    sand: "#d9956f",
    sandDot: "#b0705a",
    silhouette: "#2a1830",
  },
  night: {
    sky: ["#0b0b1f", "#0f1029", "#131533", "#171a3d", "#1c2047", "#212651", "#272c5b", "#2d3365"],
    sea: ["#2a2f5e", "#20254d", "#191d3f", "#131632"],
    cloud: "#2f3466",
    cloudShadow: "#232752",
    wave: "#3a4178",
    reflection: "#c9cde8",
    foam: "#9aa0c8",
    wetSand: "#3a3550",
    sand: "#4f4763",
    sandDot: "#3f3852",
    silhouette: "#07071a",
  },
};

// The bird has two pictures. Switching between them makes the wings flap.
// "#" is a pixel, "." is empty.
const BIRD_WINGS_UP = ["#.....#", ".##.##.", "...#..."];
const BIRD_WINGS_DOWN = ["...#...", ".##.##.", "#.....#"];

const canvas = document.getElementById("beach");
const ctx = canvas.getContext("2d");
canvas.width = WIDTH;
canvas.height = HEIGHT;

const clouds = [
  { x: 20, y: 30, speed: 3 },
  { x: 140, y: 55, speed: 5 },
  { x: 250, y: 18, speed: 2 },
];

const bird = { x: 0, y: 45, speed: 14 };

// Each leaf starts at the top of the trunk.
// direction: -1 is left, 1 is right. rise: how much it goes up first. curve: a bigger number droops less.
const PALM_LEAVES = [
  { direction: 1, length: 26, rise: 0.6, curve: 25 },
  { direction: 1, length: 20, rise: 0, curve: 20 },
  { direction: 1, length: 14, rise: 1, curve: 10 },
  { direction: -1, length: 24, rise: 0.6, curve: 25 },
  { direction: -1, length: 18, rise: 0, curve: 18 },
  { direction: -1, length: 14, rise: 1, curve: 10 },
];

const stars = makeRandomPoints(60, 0, 60);
const waveDashes = makeRandomPoints(30, HORIZON_Y + 4, SHORE_Y - 4);
const sandDots = makeRandomPoints(50, SHORE_Y + 10, HEIGHT);

function makeRandomPoints(count, minY, maxY) {
  const points = [];
  for (let i = 0; i < count; i++) {
    points.push({
      x: Math.floor(Math.random() * WIDTH),
      y: Math.floor(minY + Math.random() * (maxY - minY)),
      length: 3 + Math.floor(Math.random() * 6),
    });
  }
  return points;
}

// Returns the hour as a decimal number, for example 13.5 for 13:30.
// For testing: open index.html?hour=13 to see another time of day.
function getCurrentHour() {
  const testHour = new URLSearchParams(window.location.search).get("hour");
  if (testHour !== null) {
    return Number(testHour);
  }

  const now = new Date();
  return now.getHours() + now.getMinutes() / 60;
}

function isNight(hour) {
  if (hour >= SUNSET_HOUR || hour < SUNRISE_HOUR) {
    return true;
  }
  return false;
}

function getColors(hour) {
  if (isNight(hour)) {
    return COLORS.night;
  }
  if (hour < 8) {
    return COLORS.dawn;
  }
  if (hour < 18) {
    return COLORS.day;
  }
  return COLORS.dusk;
}

// The sun (or the moon at night) moves in an arc:
// it comes up on the left, is highest in the middle, and goes down on the right.
function getSkyLightPosition(hour) {
  let progress;
  if (isNight(hour)) {
    const nightLength = 24 - SUNSET_HOUR + SUNRISE_HOUR;
    const hoursSinceSunset = (hour - SUNSET_HOUR + 24) % 24;
    progress = hoursSinceSunset / nightLength;
  } else {
    progress = (hour - SUNRISE_HOUR) / (SUNSET_HOUR - SUNRISE_HOUR);
  }

  return {
    x: Math.round(20 + progress * (WIDTH - 40)),
    y: Math.round(HORIZON_Y - 6 - Math.sin(progress * Math.PI) * 70),
  };
}

// Draws a circle one row at a time, so the edges stay pixel sharp.
// The extra 0.5 stops one lone pixel from poking out at the top, bottom and sides.
function drawCircle(centerX, centerY, radius) {
  const roundedRadius = radius + 0.5;
  for (let dy = -radius; dy <= radius; dy++) {
    const halfWidth = Math.floor(Math.sqrt(roundedRadius * roundedRadius - dy * dy));
    ctx.fillRect(centerX - halfWidth, centerY + dy, halfWidth * 2 + 1, 1);
  }
}

// Draws a picture made of "#" and "." rows, one pixel for each "#".
function drawPixelPicture(rows, x, y) {
  rows.forEach((row, rowIndex) => {
    for (let column = 0; column < row.length; column++) {
      if (row[column] === "#") {
        ctx.fillRect(x + column, y + rowIndex, 1, 1);
      }
    }
  });
}

// Draws color bands from top to bottom, with a checkered row between two bands.
function drawBands(bandColors, topY, bottomY) {
  const bandHeight = (bottomY - topY) / bandColors.length;

  for (let i = 0; i < bandColors.length; i++) {
    ctx.fillStyle = bandColors[i];
    ctx.fillRect(0, Math.floor(topY + i * bandHeight), WIDTH, Math.ceil(bandHeight));
  }

  for (let i = 1; i < bandColors.length; i++) {
    const y = Math.floor(topY + i * bandHeight) - 1;
    ctx.fillStyle = bandColors[i];
    for (let x = y % 2; x < WIDTH; x += 2) {
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function drawSky(colors) {
  drawBands(colors.sky, 0, HORIZON_Y);
}

function drawStars(time) {
  ctx.fillStyle = STAR_COLOR;
  stars.forEach((star, i) => {
    // Each star blinks at its own moment.
    if (Math.sin(time * 2 + i) > -0.5) {
      ctx.fillRect(star.x, star.y, 1, 1);
    }
  });
}

function drawSun(colors, position) {
  ctx.fillStyle = colors.sunGlow;
  drawCircle(position.x, position.y, SUN_GLOW_RADIUS);
  ctx.fillStyle = colors.sun;
  drawCircle(position.x, position.y, SUN_RADIUS);
}

function drawMoon(position) {
  ctx.fillStyle = MOON_COLOR;
  drawCircle(position.x, position.y, MOON_RADIUS);
  ctx.fillStyle = MOON_SPOT_COLOR;
  ctx.fillRect(position.x - 4, position.y - 3, 3, 2);
  ctx.fillRect(position.x + 2, position.y + 2, 2, 2);
  ctx.fillRect(position.x - 1, position.y + 5, 2, 1);
}

function drawCloud(colors, x, y) {
  ctx.fillStyle = colors.cloud;
  ctx.fillRect(x, y + 4, 36, 4);
  ctx.fillRect(x + 6, y, 16, 4);
  ctx.fillRect(x + 24, y + 2, 8, 2);
  ctx.fillStyle = colors.cloudShadow;
  ctx.fillRect(x + 2, y + 8, 32, 1);
}

function drawClouds(colors, time) {
  // A cloud that leaves on the right comes back on the left.
  const loopWidth = WIDTH + 40;
  clouds.forEach((cloud) => {
    const x = Math.floor((cloud.x + time * cloud.speed) % loopWidth) - 40;
    drawCloud(colors, x, cloud.y);
  });
}

function drawBird(colors, time) {
  const loopWidth = WIDTH + 20;
  const x = Math.floor((bird.x + time * bird.speed) % loopWidth) - 20;
  // The bird moves up and down a little as it flies.
  const y = bird.y + Math.round(Math.sin(time * 2) * 2);
  const isWingsUp = Math.floor(time * 4) % 2 === 0;

  ctx.fillStyle = colors.silhouette;
  if (isWingsUp) {
    drawPixelPicture(BIRD_WINGS_UP, x, y);
  } else {
    drawPixelPicture(BIRD_WINGS_DOWN, x, y);
  }
}

function drawSea(colors, time, lightX) {
  drawBands(colors.sea, HORIZON_Y, HEIGHT);

  ctx.fillStyle = colors.wave;
  waveDashes.forEach((dash, i) => {
    const drift = Math.round(Math.sin(time * 0.8 + i) * 3);
    ctx.fillRect(dash.x + drift, dash.y, dash.length, 1);
  });

  // The reflection of the sun or moon: a column of lines that gets thinner closer to the shore.
  ctx.fillStyle = colors.reflection;
  for (let y = HORIZON_Y + 1; y < SHORE_Y; y += 2) {
    const distance = y - HORIZON_Y;
    const width = Math.max(2, 28 - distance * 0.5 + Math.sin(time * 3 + y) * 4);
    ctx.fillRect(Math.floor(lightX - width / 2), y, Math.floor(width), 1);
  }
}

// The water line moves in and out like the tide, with small ripples along it.
function getWaterLineY(x, time) {
  const ripple = Math.sin(x * 0.06 + time) * 2;
  const tide = Math.sin(time * 0.6) * 4;
  return Math.floor(SHORE_Y + ripple + tide);
}

function drawShore(colors, time) {
  for (let x = 0; x < WIDTH; x++) {
    const waterLineY = getWaterLineY(x, time);
    const drySandY = SHORE_Y + 7 + Math.round(Math.sin(x * 0.1));

    ctx.fillStyle = colors.wetSand;
    ctx.fillRect(x, waterLineY, 1, HEIGHT - waterLineY);
    ctx.fillStyle = colors.sand;
    ctx.fillRect(x, drySandY, 1, HEIGHT - drySandY);
    ctx.fillStyle = colors.foam;
    ctx.fillRect(x, waterLineY - 1, 1, 2);
  }

  ctx.fillStyle = colors.sandDot;
  sandDots.forEach((dot) => {
    ctx.fillRect(dot.x, dot.y, 1, 1);
  });
}

function drawPalmTree(colors, time) {
  const baseX = 30;
  const baseY = 175;
  const trunkHeight = 75;
  ctx.fillStyle = colors.silhouette;

  // The trunk bends to the right as it goes up.
  for (let i = 0; i < trunkHeight; i++) {
    const bend = Math.round(Math.sin((i / trunkHeight) * (Math.PI / 2)) * 14);
    ctx.fillRect(baseX + bend, baseY - i, 3, 1);
  }

  const topX = baseX + 15;
  const topY = baseY - trunkHeight;
  const sway = Math.sin(time * 1.5);

  PALM_LEAVES.forEach((leaf) => {
    for (let step = 0; step < leaf.length; step++) {
      const x = topX + step * leaf.direction;
      const y = topY + Math.floor((step * step) / leaf.curve - step * leaf.rise);
      // The tip of the leaf moves more than the base.
      const swayOffset = Math.round((sway * step * 2) / leaf.length);
      ctx.fillRect(x, y + swayOffset, 1, 2);
    }
  });
}

function drawFrame() {
  const time = performance.now() / 1000;
  const hour = getCurrentHour();
  const colors = getColors(hour);
  const lightPosition = getSkyLightPosition(hour);

  drawSky(colors);
  if (isNight(hour)) {
    drawStars(time);
    drawMoon(lightPosition);
  } else {
    drawSun(colors, lightPosition);
  }
  drawClouds(colors, time);
  drawBird(colors, time);
  drawSea(colors, time, lightPosition.x);
  drawShore(colors, time);
  drawPalmTree(colors, time);
}

drawFrame();
setInterval(drawFrame, 1000 / FRAMES_PER_SECOND);
