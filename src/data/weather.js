// The weather of now at a place, from Open-Meteo (free, no key, CC BY 4.0).
import { createNextAsk } from "./next-ask.js";
import { createServiceRest } from "./service-rest.js";

const SERVICE = "https://api.open-meteo.com/v1/forecast";
const ANSWER_MS = 15000;
const MINUTE_MS = 60 * 1000;
// The service has a new answer each 15 minutes.
const KEEP_MS = 15 * MINUTE_MS;
// While no new one comes the last answer stays, but not for longer: then it may have turned to rain.
const OLDEST_MS = 60 * MINUTE_MS;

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

// Each new place under the mouse is a question, so a service that is down gets a rest from all of them. Whoever still waits for an
// answer asks again by itself.
const service = createServiceRest(() => {});

export const nameWeather = (code) => WORDS.find(([last]) => code <= last)?.[1] ?? "";

// "−6 °C" with a real minus.
export function formatTemperature(degrees) {
  return `${Math.round(degrees) + 0} °C`.replace("-", "−");
}

// Gives null for an answer without its numbers: they would turn into 0 °C and a clear sky.
function readNow({ current = {} }) {
  const { temperature_2m: degrees, weather_code: code } = current;
  return [degrees, code].every(Number.isFinite) ? { degrees, words: nameWeather(code) } : null;
}

// count: of how many places.
async function ask(address, count) {
  const response = await fetch(address, { signal: AbortSignal.timeout(ANSWER_MS) });
  if (!response.ok) {
    throw new Error(`${address} answered ${response.status}`);
  }
  // For one place it is no list.
  const answers = [await response.json()].flat();
  if (answers.length !== count) {
    throw new Error(`${address} answered for ${answers.length} places`);
  }
  const weather = answers.map(readNow);
  if (weather.every((one) => one === null)) {
    throw new Error("The weather has no numbers");
  }
  return weather;
}

// One question for all the places. Gives { degrees, words } for each of them, with null for one without numbers, or
// null when the service does not answer.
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
  if (service.getRoom(1) === 0) {
    return Promise.resolve(null);
  }
  const answer = ask(address, places.length).then(
    (weather) => {
      service.works();
      return weather;
    },
    () => {
      service.fails();
      kept.delete(address);
      return null;
    },
  );
  kept.set(address, { atMs: Date.now(), answer });
  return answer;
}

// The weather of all the places that someone looks at, for as long as they stay. show: gets each new list of { degrees, words }, and
// null when there is none that is still true.
export function createWeatherWatchOfAll(show) {
  const nextAsk = createNextAsk();
  // The list of the places, or null.
  let here = null;
  let answeredAtMs = 0;

  async function ask() {
    const places = here;
    nextAsk.asks(KEEP_MS);
    const answers = await getWeatherOfAll(places);
    if (here !== places) {
      return;
    }
    if (answers !== null) {
      answeredAtMs = Date.now();
      show(answers);
      return;
    }
    nextAsk.fails();
    if (Date.now() - answeredAtMs >= OLDEST_MS) {
      show(null);
    }
  }

  return {
    // places: null stops it.
    watch(places) {
      here = places;
      answeredAtMs = 0;
      if (places !== null) {
        ask();
      }
    },
    // Runs each second.
    update() {
      if (here !== null && !document.hidden && nextAsk.isDue()) {
        ask();
      }
    },
  };
}

// The same for one place. show: gets { degrees, words } or null.
export function createWeatherWatch(show) {
  const { watch, update } = createWeatherWatchOfAll((answers) => show(answers && answers[0]));
  return { watch: (place) => watch(place && [place]), update };
}
