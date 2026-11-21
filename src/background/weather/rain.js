// Rain: thin streaks that fall fast, in front of everything. The wind slants them.

// The most streaks, for heavy rain (amount 1).
const MAX_RAIN_STREAKS = 220;
const rainStreaks = makeRandomPoints(MAX_RAIN_STREAKS, 0, HEIGHT);
const RAIN_FALL_SPEED = 160;
const RAIN_COLOR = "#c8d8ea";
// How many fine pixels long a streak is.
const RAIN_STREAK_LENGTH = 6;

// amount goes from 0 to 1. The streaks take half of the sky's tint: they are darker at night,
// but they still catch some light, or they vanish against the dark.
function drawRain(amount, skyColors, time) {
  const streakCount = Math.round(MAX_RAIN_STREAKS * amount);
  // A strong wind slants the rain more. At 40 km/h, a streak moves 1 step sideways for each step down.
  const slant = Math.min(1, weather.windSpeed / 40) + 0.3;
  ctx.fillStyle = mixColors(RAIN_COLOR, skyColors.tint, skyColors.tintAmount * 0.5);
  ctx.globalAlpha = 0.75;
  for (let i = 0; i < streakCount; i++) {
    const streak = rainStreaks[i];
    // Some fall a little faster than others.
    const fallSpeed = RAIN_FALL_SPEED * (1 + (i % 3) * 0.15);
    const y = (streak.y + time * fallSpeed) % HEIGHT;
    const x = (((streak.x + y * slant) % WIDTH) + WIDTH) % WIDTH;
    // A streak is a short line of fine pixels down a slope.
    for (let step = 0; step < RAIN_STREAK_LENGTH; step++) {
      const stepX = toFinePixel(x + step * slant * FINE_PIXEL);
      const stepY = toFinePixel(y + step * FINE_PIXEL);
      ctx.fillRect(stepX, stepY, FINE_PIXEL, FINE_PIXEL);
    }
  }
  ctx.globalAlpha = 1;
}
