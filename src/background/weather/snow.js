// Snow: flakes that drift down in front of everything, in any season.

// The most flakes, for heavy snow (amount 1).
const MAX_SNOWFLAKES = 130;
const snowflakes = makeRandomPoints(MAX_SNOWFLAKES, 0, HEIGHT);
const SNOW_COLOR = "#ffffff";

// amount goes from 0 to 1. The flakes take a little of the sky's tint, so they are grey at night.
function drawSnow(amount, skyColors, time) {
  const flakeCount = Math.round(MAX_SNOWFLAKES * amount);
  const color = mixColors(SNOW_COLOR, skyColors.tint, skyColors.tintAmount * 0.6);
  drawFallingThings(snowflakes.slice(0, flakeCount), time, {
    colors: [color],
    size: FINE_PIXEL,
    fallSpeed: 8,
    // drawFallingThings makes it stronger with the wind.
    windSpeed: 2,
    swayWidth: 2,
  });
}
