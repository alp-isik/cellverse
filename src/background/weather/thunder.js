// Thunder: in a storm, a lightning bolt strikes every THUNDER_EVERY_SECONDS, at its own place,
// and the whole scene flashes white for a moment.

const THUNDER_EVERY_SECONDS = 7;
const FLASH_SECONDS = 0.3;
const BOLT_COLOR = "#fffbe8";
const FLASH_COLOR = "#ffffff";

// The bolt goes down in short zigzag steps, from the top of the sky to near the horizon.
const BOLT_STEP_HEIGHT = 6;

function drawThunder(time) {
  const strike = Math.floor(time / THUNDER_EVERY_SECONDS);
  const secondsSinceStrike = time - strike * THUNDER_EVERY_SECONDS;
  if (secondsSinceStrike >= FLASH_SECONDS) {
    return;
  }
  // The flash fades out over FLASH_SECONDS.
  const fade = 1 - secondsSinceStrike / FLASH_SECONDS;

  ctx.fillStyle = FLASH_COLOR;
  ctx.globalAlpha = 0.35 * fade;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // pseudoRandom gives each strike its own place and its own zigzag.
  ctx.fillStyle = BOLT_COLOR;
  ctx.globalAlpha = fade;
  let x = 40 + pseudoRandom(strike, 1) * (WIDTH - 80);
  for (let y = 0; y < HORIZON_Y - 20; y += BOLT_STEP_HEIGHT) {
    const nextX = x + (pseudoRandom(strike, y) - 0.5) * 8;
    drawLine(x, y, nextX, y + BOLT_STEP_HEIGHT, 1);
    x = nextX;
  }
  ctx.globalAlpha = 1;
}
