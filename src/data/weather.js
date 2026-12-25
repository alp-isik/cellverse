// The weather of now at a place, from Open-Meteo (free, no key, CC BY 4.0).
const SERVICE = "https://api.open-meteo.com/v1/forecast";
const ANSWER_MS = 15000;
// The service has a new answer each 15 minutes.
export const KEEP_MS = 15 * 60 * 1000;

// The numbers of the World Meteorological Organization, each group with its last number.
const WORDS = [
  [0, "clear sky"],
  [1, "mostly clear"],
  [2, "some clouds"],
  [3, "cloudy"],
  [48, "fog"],
  [57, "drizzle"],
  [61, "light rain"],
  [65, "rain"],
  [67, "freezing rain"],
  [71, "light snow"],
  [77, "snow"],
  [82, "rain showers"],
  [86, "snow showers"],
  [99, "thunderstorm"],
];

// The answers of the last minutes, and the ones on their way: { atMs, answer } by address.
const kept = new Map();

export const nameWeather = (code) => WORDS.find(([last]) => code <= last)?.[1] ?? "";

// "−6 °C" with a real minus.
export function formatTemperature(degrees) {
  return `${Math.round(degrees) + 0} °C`.replace("-", "−");
}

async function ask(address) {
  const response = await fetch(address, { signal: AbortSignal.timeout(ANSWER_MS) });
  if (!response.ok) {
    throw new Error(`${address} answered ${response.status}`);
  }
  // For one place it is no list.
  return [await response.json()].flat().map(({ current }) => ({
    degrees: current.temperature_2m,
    words: nameWeather(current.weather_code),
  }));
}

// One question for all the places. Gives { degrees, words } for each of them, or null when the service does not answer.
export function getWeatherOfAll(places) {
  const params = new URLSearchParams({
    latitude: places.map(({ latitude }) => latitude.toFixed(2)).join(),
    longitude: places.map(({ longitude }) => longitude.toFixed(2)).join(),
    current: "temperature_2m,weather_code",
  });
  const address = `${SERVICE}?${params}`;
  const known = kept.get(address);
  if (known !== undefined && Date.now() - known.atMs < KEEP_MS) {
    return known.answer;
  }
  const answer = ask(address).catch(() => {
    kept.delete(address);
    return null;
  });
  kept.set(address, { atMs: Date.now(), answer });
  return answer;
}

export async function getWeather(place) {
  const answers = await getWeatherOfAll([place]);
  return answers === null ? null : answers[0];
}
