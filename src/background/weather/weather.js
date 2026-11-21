// The weather: the real weather at the page's place (place in sun.js), from the free Open-Meteo API
// (no key). It asks again every WEATHER_REFRESH_MINUTES. The weather is separate from the season,
// so a winter day can be clear and a summer day can be rainy.
// For testing, ?weather=rain in the address (or the Weather row in the demo panel) picks a weather.
// Without the network, the weather stays clear.

const WEATHER_REFRESH_MINUTES = 15;

// How each kind of weather looks. cloudCover goes from 0 (clear) to 1 (overcast). rain and snow go
// from 0 (none) to 1 (heavy).
const WEATHER_LOOKS = {
  clear: { cloudCover: 0, rain: 0, snow: 0 },
  cloudy: { cloudCover: 0.5, rain: 0, snow: 0 },
  overcast: { cloudCover: 1, rain: 0, snow: 0 },
  rain: { cloudCover: 1, rain: 0.6, snow: 0 },
  snow: { cloudCover: 0.9, rain: 0, snow: 0.7 },
  storm: { cloudCover: 1, rain: 1, snow: 0 },
};

// The weather now. temperature is in degrees C, and null until the first answer comes.
// windSpeed is in km/h.
const weather = { kind: "clear", temperature: null, windSpeed: 0 };

// Turns a weather code from Open-Meteo (the WMO codes) into one of the kinds in WEATHER_LOOKS.
// Fog has no look of its own yet, so it counts as overcast.
function getWeatherKind(code) {
  if (code <= 1) {
    return "clear";
  }
  if (code === 2) {
    return "cloudy";
  }
  if (code === 3 || code === 45 || code === 48) {
    return "overcast";
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return "snow";
  }
  if (code >= 95) {
    return "storm";
  }
  // Drizzle (51 to 57), rain (61 to 67) and rain showers (80 to 82).
  return "rain";
}

// The weather kind from ?weather= in the address, or null when there is none.
function getTestWeatherKind() {
  const testKind = getTestValue("weather");
  if (Object.hasOwn(WEATHER_LOOKS, testKind)) {
    return testKind;
  }
  return null;
}

// The look of the weather to show: the test weather, or the real one.
function getWeatherLook() {
  const testKind = getTestWeatherKind();
  if (testKind !== null) {
    return WEATHER_LOOKS[testKind];
  }
  return WEATHER_LOOKS[weather.kind];
}

// Asks Open-Meteo for the weather now. The place is rounded to about 1 km, which is enough for
// the weather. If the network or the API fails, the last weather stays.
async function refreshWeather() {
  const params = new URLSearchParams({
    latitude: place.latitude.toFixed(2),
    longitude: place.longitude.toFixed(2),
    current: "temperature_2m,weather_code,wind_speed_10m",
  });
  try {
    const response = await fetch("https://api.open-meteo.com/v1/forecast?" + params.toString());
    if (!response.ok) {
      return;
    }
    const answer = await response.json();
    weather.kind = getWeatherKind(answer.current.weather_code);
    weather.temperature = answer.current.temperature_2m;
    weather.windSpeed = answer.current.wind_speed_10m;
    showWeatherWidget();
  } catch (error) {
    // No network, or a broken answer. The last weather stays.
  }
}

// Shows the temperature under the clock, once it is known.
function showWeatherWidget() {
  const widget = document.getElementById("weather-widget");
  if (weather.temperature === null) {
    widget.hidden = true;
    return;
  }
  widget.hidden = false;
  widget.textContent = `${Math.round(weather.temperature)}°C`;
}

// The sky colors with the weather in them. Clouds make the sky and the ground greyer and a bit
// darker, by day more than by night. Under a full cover, the sun, the moon and their reflection are
// hidden. starBrightness stays, because the lights (lighthouse, windows) use it to know it is dark.
const OVERCAST_SKY_COLOR = "#8d96a3";
const OVERCAST_GROUND_TINT = "#5f6873";

function addWeatherToSky(skyColors) {
  const look = getWeatherLook();
  if (look.cloudCover === 0) {
    return skyColors;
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
    tintAmount: Math.min(0.8, skyColors.tintAmount + look.cloudCover * 0.25 * dayShare),
    isLightHidden: look.cloudCover >= 0.9,
  };
}

// Clouds hide the stars, but the night is as dark as before.
function getVisibleStarBrightness(skyColors) {
  return skyColors.starBrightness * (1 - getWeatherLook().cloudCover);
}

// More clouds when it is cloudy: they drift slower and lower than the 3 clouds of a clear day.
const WEATHER_CLOUDS = [
  { x: 80, y: 34, speed: 1.5, puffs: BIG_CLOUD },
  { x: 200, y: 52, speed: 2.5, puffs: SMALL_CLOUD },
  { x: 300, y: 44, speed: 3.5, puffs: BIG_CLOUD },
  { x: 30, y: 70, speed: 4, puffs: SMALL_CLOUD },
];

function drawWeatherClouds(skyColors, time) {
  const look = getWeatherLook();
  if (look.cloudCover < 0.5) {
    return;
  }
  const loopWidth = WIDTH + 50;
  WEATHER_CLOUDS.forEach((cloud) => {
    const x = Math.floor((cloud.x + time * cloud.speed) % loopWidth) - 50;
    drawCloud(skyColors, cloud.puffs, x, cloud.y);
  });
}

// Rain and snow fall in front of everything, so they are drawn on the screen after the world.
function drawWeatherInFront(skyColors, time) {
  const look = getWeatherLook();
  if (look.rain > 0) {
    drawRain(look.rain, skyColors, time);
  }
  if (look.snow > 0) {
    drawSnow(look.snow, skyColors, time);
  }
}

function startWeather() {
  if (getTestWeatherKind() !== null) {
    return;
  }
  refreshWeather();
  setInterval(refreshWeather, WEATHER_REFRESH_MINUTES * 60 * 1000);
}
