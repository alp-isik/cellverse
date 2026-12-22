// The weather in the scene: clouds make the sky and the ground greyer and hide the stars, and fog,
// rain, snow, hail and the lightning flash are drawn in front of everything.

import { mixColors } from "../drawing/colors.js";
import { drawRain } from "./rain.js";
import { drawSnow } from "./snow.js";
import { drawHail } from "./hail.js";
import { drawFog } from "./fog.js";
import { drawLightningFlash } from "./thunder.js";
import { getWeatherLook } from "./weather.js";

// The sky colors with the weather in them. Clouds make the sky and the ground greyer and a bit
// darker, by day more than by night. Under a full cover, the sun, the moon and their reflection are
// hidden. starBrightness stays, because the lights (lighthouse, windows) use it to know it is dark.
const OVERCAST_SKY_COLOR = "#8d96a3";

const OVERCAST_GROUND_TINT = "#5f6873";

// lightVisibility is how clearly the sun or the moon shows: 1 in a clear sky. Clouds dim it a bit, and
// fog makes it a pale disc. lightStrength (see moon.js) is how strong its reflection is: clouds make it
// weaker, and fog hides it. look: the weather, see WEATHER_LOOKS in weather.js.
export function addWeatherToSky(skyColors, look = getWeatherLook()) {
  if (look.cloudCover === 0) {
    return { ...skyColors, lightVisibility: 1 };
  }
  // At night the sky is dark anyway, so the clouds change it less.
  const dayShare = 1 - skyColors.starBrightness;
  const greyAmount = look.cloudCover * (0.25 + 0.4 * dayShare);
  return {
    ...skyColors,
    bands: skyColors.bands.map((color) => mixColors(color, OVERCAST_SKY_COLOR, greyAmount)),
    cloud: mixColors(skyColors.cloud, OVERCAST_SKY_COLOR, greyAmount),
    cloudLight: mixColors(skyColors.cloudLight, OVERCAST_SKY_COLOR, greyAmount),
    cloudShadow: mixColors(skyColors.cloudShadow, OVERCAST_SKY_COLOR, greyAmount),
    tint: mixColors(skyColors.tint, OVERCAST_GROUND_TINT, look.cloudCover * dayShare),
    // Rain makes the ground wet, so a bit darker still.
    tintAmount: Math.min(
      0.8,
      skyColors.tintAmount + (look.cloudCover * 0.25 + look.rain * 0.1) * dayShare,
    ),
    isLightHidden: look.cloudCover >= 0.9,
    lightVisibility: 1 - 0.3 * look.cloudCover - 0.4 * look.fog,
    lightStrength: skyColors.lightStrength * (1 - 0.5 * look.cloudCover) * (1 - look.fog),
  };
}

// Clouds hide the stars, but the night is as dark as before.
export function getVisibleStarBrightness(skyColors) {
  return skyColors.starBrightness * (1 - getWeatherLook().cloudCover);
}

// Fog, rain, snow, hail and the lightning flash are in front of everything, so they are drawn on the screen
// after the world. The lightning bolt is in the sky (see thunder.js), and the cloud shadows on the
// ground of each scene (see cloud-shadows.js).
export function drawWeatherInFront(skyColors, time) {
  const look = getWeatherLook();
  if (look.fog > 0) {
    drawFog(look.fog, skyColors);
  }
  if (look.rain > 0) {
    drawRain(look.rain, skyColors, time);
  }
  if (look.snow > 0) {
    drawSnow(look.snow, skyColors, time);
  }
  if (look.hail > 0) {
    drawHail(look.hail, skyColors, time);
  }
  if (look.thunder) {
    drawLightningFlash(time);
  }
}
