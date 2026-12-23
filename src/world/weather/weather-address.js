// The question to Open-Meteo for the weather now. start.js asks it before the app is there, so both need the same address.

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
  });
  return "https://api.open-meteo.com/v1/forecast?" + params.toString();
}
