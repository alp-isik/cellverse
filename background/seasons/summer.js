// Summer: a beach with a palm tree.

// Daytime colors. At other times of day, the sky tint mixes into them.
const SUMMER_COLORS = {
  sea: ["#3f8fd0", "#2f7cc0", "#2569ad", "#1d5898"],
  wave: "#7cc0ec",
  foam: "#ffffff",
  wetSand: "#c9a27a",
  sand: "#f2d39b",
  sandDot: "#d9b680",
  palmTrunk: "#a0784a",
  palmRing: "#6b4f31",
  palmLeafLight: "#a6d84a",
  palmLeaf: "#5fae3a",
  palmLeafShade: "#2e7a2e",
  coconut: "#5a3a22",
};

const SHORE_Y = 140;

// Each leaf starts at the top of the trunk.
// direction: -1 is left, 1 is right. rise: how much it goes up first. curve: a bigger number droops less.
const PALM_LEAVES = [
  { direction: 1, length: 32, rise: 0.6, curve: 30 },
  { direction: 1, length: 24, rise: 0, curve: 24 },
  { direction: 1, length: 16, rise: 1, curve: 12 },
  { direction: -1, length: 30, rise: 0.6, curve: 30 },
  { direction: -1, length: 22, rise: 0, curve: 22 },
  { direction: -1, length: 16, rise: 1, curve: 12 },
  { direction: 1, length: 18, rise: 1.4, curve: 8 },
  { direction: -1, length: 18, rise: 1.4, curve: 8 },
];

const waveDashes = makeRandomPoints(30, HORIZON_Y + 4, SHORE_Y - 4);
const sandDots = makeRandomPoints(50, SHORE_Y + 10, HEIGHT);

function drawSea(colors, time, sky) {
  drawBands(colors.sea, HORIZON_Y, HEIGHT);

  ctx.fillStyle = colors.wave;
  waveDashes.forEach((dash, i) => {
    const drift = Math.round(Math.sin(time * 0.8 + i) * 3);
    ctx.fillRect(dash.x + drift, dash.y, dash.length, 1);
  });

  drawReflection(sky, HORIZON_Y, SHORE_Y, time);
}

// The water line moves in and out like the tide, with small ripples along it.
function getWaterLineY(x, time) {
  const ripple = Math.sin(x * 0.06 + time) * 2;
  const tide = Math.sin(time * 0.6) * 4;
  return toFinePixel(SHORE_Y + ripple + tide);
}

function drawShore(colors, time) {
  for (let x = 0; x < WIDTH; x += FINE_PIXEL) {
    const waterLineY = getWaterLineY(x, time);
    const drySandY = SHORE_Y + 7 + Math.round(Math.sin(x * 0.1));

    ctx.fillStyle = colors.wetSand;
    ctx.fillRect(x, waterLineY, FINE_PIXEL, HEIGHT - waterLineY);
    ctx.fillStyle = colors.sand;
    ctx.fillRect(x, drySandY, FINE_PIXEL, HEIGHT - drySandY);
    ctx.fillStyle = colors.foam;
    ctx.fillRect(x, waterLineY - 1, FINE_PIXEL, 3 * FINE_PIXEL);
  }

  ctx.fillStyle = colors.sandDot;
  sandDots.forEach((dot) => {
    ctx.fillRect(dot.x, dot.y, 1, 1);
  });
}

function drawPalmTree(colors, time) {
  const baseX = 30;
  const baseY = 178;
  const trunkHeight = 85;
  const trunkBend = 16;

  // The trunk bends to the right as it goes up. A thin darker ring every 3 steps makes it look
  // like a palm, and the right edge is in shade.
  for (let i = 0; i < trunkHeight; i += FINE_PIXEL) {
    const x = baseX + toFinePixel(Math.sin((i / trunkHeight) * (Math.PI / 2)) * trunkBend);
    if (i % 3 === 0) {
      ctx.fillStyle = colors.palmRing;
    } else {
      ctx.fillStyle = colors.palmTrunk;
    }
    ctx.fillRect(x, baseY - i, 4, FINE_PIXEL);
    ctx.fillStyle = colors.palmRing;
    ctx.fillRect(x + 3, baseY - i, 1, FINE_PIXEL);
  }

  // The middle of the 4-pixel-wide trunk top.
  const topX = baseX + trunkBend + 2;
  const topY = baseY - trunkHeight;

  ctx.fillStyle = colors.coconut;
  drawCircle(topX - 2, topY + 3, 2);
  drawCircle(topX + 2, topY + 4, 2);

  // Each leaf is a stem with thin strokes (leaflets) along it, like a feather.
  // The leaf is drawn one fine pixel at a time, so there is one leaflet per fine pixel.
  const sway = Math.sin(time * 1.5);
  PALM_LEAVES.forEach((leaf) => {
    let previousY = topY;
    for (let step = 0; step < leaf.length; step += FINE_PIXEL) {
      const x = topX + step * leaf.direction;
      // The tip of the leaf moves more than the base.
      const swayOffset = toFinePixel((sway * step * 2) / leaf.length);
      const y = topY + toFinePixel((step * step) / leaf.curve - step * leaf.rise) + swayOffset;
      // Where the leaf droops fast, fill the rows it skipped, so the stem has no holes.
      const skippedRows = Math.max(0, y - previousY - FINE_PIXEL);
      // Rounding keeps this exact, even when FINE_PIXEL is a third of a step.
      const isEvenLeaflet = Math.round(step / FINE_PIXEL) % 2 === 0;

      // Leaflets hang down from the stem and lean toward the tip. They are longest in the middle
      // of the leaf. A random extra length makes the bottom edge ragged, like single strokes.
      // Each leaflet is light near the stem, where the sun hits it, and darker further down.
      // leafletLength counts fine pixels.
      const middleLength = Math.round(12 * Math.sin((Math.PI * step) / leaf.length));
      const leafletLength = 4 + middleLength + Math.floor(pseudoRandom(x, step) * 4);
      for (let i = 0; i < leafletLength; i++) {
        if (i < leafletLength / 3) {
          ctx.fillStyle = colors.palmLeafLight;
        } else if (isEvenLeaflet) {
          ctx.fillStyle = colors.palmLeaf;
        } else {
          ctx.fillStyle = colors.palmLeafShade;
        }
        const leafletX = x + Math.floor(i / 2) * FINE_PIXEL * leaf.direction;
        const leafletY = y + (i + 1) * FINE_PIXEL;
        ctx.fillRect(leafletX, leafletY, FINE_PIXEL, FINE_PIXEL);
      }

      // Short leaflets stick up from the top of the stem and lean toward the tip.
      if (isEvenLeaflet && step < leaf.length - 3) {
        ctx.fillStyle = colors.palmLeaf;
        for (let i = 0; i < 4; i++) {
          ctx.fillRect(x + i * FINE_PIXEL * leaf.direction, y - (i + 1) * FINE_PIXEL, FINE_PIXEL, FINE_PIXEL);
        }
      }

      ctx.fillStyle = colors.palmLeafLight;
      ctx.fillRect(x, y - skippedRows, FINE_PIXEL, 1 + skippedRows);
      previousY = y;
    }
  });
}

function drawSummer(colors, time, sky) {
  drawSea(colors, time, sky);
  drawShore(colors, time);
  drawPalmTree(colors, time);
}
