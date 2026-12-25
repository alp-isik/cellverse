// A film comes on the screen, without a player of YouTube.
import { afterEach, expect, test, vi } from "vitest";

vi.mock("../src/films/player.js", () => ({ createPlayer: () => ({ stop() {} }) }));

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("whoever may lie over the film hears of it before the player is on the page", async () => {
  vi.useFakeTimers();
  const steps = [];
  const element = { append: () => steps.push("player") };
  const body = { classList: { add() {}, remove() {} } };
  vi.stubGlobal("document", { getElementById: () => element, body });
  vi.stubGlobal("addEventListener", () => {});
  const { createFilmScreen } = await import("../src/films/film-screen.js");
  createFilmScreen({ onNews() {}, onTouch() {}, onShow: () => steps.push("told") }).show({});
  expect(steps).toEqual(["told", "player"]);
});
