// The weather icons, beside the words in the title and in the menu: thin lines in the color of the text, one path for each
// on a field of 24 x 24. weather-icon.css has their size and how thick the lines are.

const CLOUD = "M7 17.8h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.2 10.2a3.85 3.85 0 0 0 .8 7.6Z";
// The cloud of the weather that falls: higher, so there is room under it.
const HIGH_CLOUD = "M7 14.5h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.2 6.9a3.85 3.85 0 0 0 .8 7.6Z";
// With a gap in its lower edge for the lightning.
const OPEN_CLOUD = "M15.8 14.5H17a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.2 6.9a3.85 3.85 0 0 0 .8 7.6h1.2";
// The cloud in front of the sun or the moon.
const LOW_CLOUD = "M9.2 20.8h8.1a3.4 3.4 0 0 0 .5-6.76 5 5 0 0 0-9.5.3A3.25 3.25 0 0 0 9.2 20.8Z";

export const WEATHER_ICONS = {
  sun: "M16.2 12a4.2 4.2 0 1 1-8.4 0 4.2 4.2 0 0 1 8.4 0ZM12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4",
  moon: "M20 14.3A8.3 8.3 0 1 1 9.7 4a6.6 6.6 0 0 0 10.3 10.3Z",
  sunAndCloud: `${LOW_CLOUD}M5.2 11.7a3.7 3.7 0 1 1 6.6-3.2M8.6 2.6v1.4M2 9.2h1.4M3.9 4.6l1 1M13.3 4.6l-1 1`,
  moonAndCloud: `${LOW_CLOUD}M5.6 13A5 5 0 0 1 8.3 3.8a4.2 4.2 0 0 0 4.4 5.3`,
  cloud: CLOUD,
  fog: `${HIGH_CLOUD}M4.5 18h10.8M18.3 18h1.2M7.5 21.3h9.8`,
  rain: `${HIGH_CLOUD}M8.6 17.8l-1.2 3.4M12.6 17.8l-1.2 3.4M16.6 17.8l-1.2 3.4`,
  snow: "M12 2.8v18.4M20 7.4 4 16.6M4 7.4l16 9.2M9.4 4.8 12 7.4l2.6-2.6M16.9 6.1 16 9.7l3.5 1M19.5 13.3l-3.5 1 .9 3.6M14.6 19.2 12 16.6l-2.6 2.6M7.1 17.9l.9-3.6-3.5-1M4.5 10.7l3.5-1-.9-3.6",
  lightning: `${OPEN_CLOUD}M12.9 11.6l-2.8 4.6h3.8l-2.8 4.8`,
  hail: `${HIGH_CLOUD}M8.35 18a.45.45 0 1 1-.9 0 .45.45 0 0 1 .9 0ZM12.45 20.6a.45.45 0 1 1-.9 0 .45.45 0 0 1 .9 0ZM16.55 18a.45.45 0 1 1-.9 0 .45.45 0 0 1 .9 0Z`,
};

// The icon of each kind of weather (WEATHER_LOOKS in world/weather/weather.js), by day and at night.
const KIND_ICONS = {
  clear: { day: "sun", night: "moon" },
  cloudy: { day: "sunAndCloud", night: "moonAndCloud" },
  overcast: { day: "cloud", night: "cloud" },
  fog: { day: "fog", night: "fog" },
  rain: { day: "rain", night: "rain" },
  snow: { day: "snow", night: "snow" },
  storm: { day: "lightning", night: "lightning" },
  hail: { day: "hail", night: "hail" },
};

export const WEATHER_ICON_KINDS = Object.keys(KIND_ICONS);

// The name of the icon in WEATHER_ICONS.
export function getWeatherIconName(kind, isNight) {
  return KIND_ICONS[kind][isNight ? "night" : "day"];
}

// Shows the icon in an <svg class="weather-icon"> that has one <path>.
export function showWeatherIcon(svg, kind, isNight) {
  const name = getWeatherIconName(kind, isNight);
  if (svg.dataset.icon !== name) {
    svg.dataset.icon = name;
    svg.firstElementChild.setAttribute("d", WEATHER_ICONS[name]);
  }
}
