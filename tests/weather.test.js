// The weather of one place and of many, with the two forms of answer that Open-Meteo gives.
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const HANKO = { latitude: 59.82, longitude: 22.97 };
const TEIDE = { latitude: 28.3, longitude: -16.51 };
const now = (degrees, code) => ({ current: { temperature_2m: degrees, weather_code: code } });

let asked;
let weather;

function answerWith(body, status = 200) {
  vi.stubGlobal("fetch", async (address) => {
    asked.push(new URL(address).searchParams);
    return Response.json(body, { status });
  });
}

beforeEach(async () => {
  asked = [];
  vi.resetModules();
  vi.stubGlobal("addEventListener", () => {});
  weather = await import("../src/data/weather.js");
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("many places take one question, and the answers keep their order", async () => {
  answerWith([now(-3.4, 71), now(12, 0)]);
  expect(await weather.getWeatherOfAll([HANKO, TEIDE])).toEqual([
    { degrees: -3.4, words: "light snow" },
    { degrees: 12, words: "clear sky" },
  ]);
  expect(asked.map((params) => [params.get("latitude"), params.get("longitude")])).toEqual([
    ["59.82,28.30", "22.97,-16.51"],
  ]);
});

test("one place gets an answer that is no list", async () => {
  answerWith(now(7, 3));
  expect(await weather.getWeatherOfAll([HANKO])).toEqual([{ degrees: 7, words: "cloudy" }]);
});

test("a service that is down rests, however many places the mouse visits, and then works again", async () => {
  vi.useFakeTimers();
  answerWith({}, 500);
  const visit = (count) =>
    Promise.all(
      Array.from({ length: count }, (_, i) =>
        weather.getWeatherOfAll([{ latitude: i, longitude: Math.random() * 90 }]),
      ),
    );
  await visit(8);
  await visit(50);
  expect(asked).toHaveLength(8);
  await vi.advanceTimersByTimeAsync(5000);
  answerWith(now(7, 3));
  expect(await weather.getWeatherOfAll([HANKO])).toEqual([{ degrees: 7, words: "cloudy" }]);
});

test("a service that is down gives null, and is asked again the next time", async () => {
  answerWith({}, 500);
  expect(await weather.getWeatherOfAll([HANKO])).toBeNull();
  answerWith(now(7, 3));
  expect(await weather.getWeatherOfAll([HANKO])).toEqual([{ degrees: 7, words: "cloudy" }]);
});

test.each([
  ["no temperature", now(null, 0)],
  ["no code", now(7, null)],
  ["a text in place of a number", now("7", 3)],
  ["no numbers at all", {}],
  ["an empty list", []],
  ["more places than were asked for", [now(7, 3), now(8, 3)]],
])("an answer with %s is no weather, and is asked again the next time", async (_, body) => {
  answerWith(body);
  expect(await weather.getWeatherOfAll([HANKO])).toBeNull();
  answerWith(now(7, 3));
  expect(await weather.getWeatherOfAll([HANKO])).toEqual([{ degrees: 7, words: "cloudy" }]);
});

test("without numbers the watch of a place shows no weather", async () => {
  vi.stubGlobal("document", { hidden: false });
  for (const body of [now(null, null), []]) {
    answerWith(body);
    const show = vi.fn();
    weather.createWeatherWatch(show).watch(HANKO);
    await vi.waitFor(() => expect(show).toHaveBeenCalled());
    expect(show.mock.calls).toEqual([[null]]);
  }
});

test("one place without numbers takes the weather of no other place away", async () => {
  answerWith([now(-3.4, 71), now(12, null)]);
  expect(await weather.getWeatherOfAll([HANKO, TEIDE])).toEqual([
    { degrees: -3.4, words: "light snow" },
    null,
  ]);
});
