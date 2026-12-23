// The question to Open-Meteo for the weather now, and for the one of tomorrow. start.js asks it before the app is there, so both need
// the same address.

const VALUES = [
  "temperature_2m",
  "weather_code",
  "wind_speed_10m",
  "wind_direction_10m",
  "cloud_cover_low",
  "cloud_cover_mid",
  "cloud_cover_high",
  "snow_depth",
];

export function getWeatherAddress({ latitude, longitude }) {
  const params = new URLSearchParams({
    latitude: latitude.toFixed(2),
    longitude: longitude.toFixed(2),
    current: VALUES.join(","),
    // Today and tomorrow, from midnight to midnight at the place. The answer also names the time zone, for a place that has
    // only a guessed one.
    daily: "weather_code",
    forecast_days: 2,
    timezone: "auto",
  });
  return "https://api.open-meteo.com/v1/forecast?" + params.toString();
}
