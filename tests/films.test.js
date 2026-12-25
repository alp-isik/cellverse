import { expect, test } from "vitest";
import { createCameras, loadCameras } from "../src/cameras/cameras.js";
import { FILMS, isFilm, isFromYoutube } from "../src/films/films.js";
import { isDark } from "../src/films/open-player.js";
import { getPlayerAddress, readMessage } from "../src/films/player.js";
import { getFullPicture, getSmallPicture } from "../src/data/camera-pictures.js";

const youtubeFilms = FILMS.filter(isFromYoutube);
const openFilms = FILMS.filter((film) => !isFromYoutube(film));

test("no film has the address of a camera or of another film", async () => {
  const cameras = await loadCameras();
  expect(FILMS.filter(({ id }) => cameras.findByAddress(id) !== null)).toEqual([]);
  expect(new Set(FILMS.map(({ id }) => id)).size).toBe(FILMS.length);
  expect(new Set(FILMS.map(({ youtube, stream }) => youtube ?? stream)).size).toBe(FILMS.length);
});

test("one place has one film, so no dot hides another", () => {
  FILMS.forEach((film, index) => {
    const { km } = createCameras(FILMS).findNearest(film, (other) => other !== index);
    expect(km).toBeGreaterThan(50);
  });
});

test("each film has a clock and a place", () => {
  for (const { zone, latitude, longitude } of FILMS) {
    expect(() => new Intl.DateTimeFormat("en", { timeZone: zone })).not.toThrow();
    expect(Math.abs(latitude)).toBeLessThan(90);
    expect(Math.abs(longitude)).toBeLessThan(180);
  }
});

test("a film from YouTube links to its page there", () => {
  for (const { youtube, source } of youtubeFilms) {
    expect(youtube).toMatch(/^[\w-]{11}$/);
    expect(source.link).toBe(`https://www.youtube.com/watch?v=${youtube}`);
  }
});

test("an open stream is a film too, comes safely, and names its owner and its terms", () => {
  expect(openFilms.length).toBeGreaterThan(0);
  for (const film of openFilms) {
    expect(isFilm(film)).toBe(true);
    expect(film.stream).toMatch(/^https:.+\.m3u8$/);
    expect(film.source.name).not.toBe("");
    expect(film.source.link).toMatch(/^https:/);
    expect(film.source.licenseLink).toMatch(/^https:/);
  }
});

test("a picture with one bright point is not dark", () => {
  const black = [10, 12, 27, 255, 0, 0, 0, 255];
  expect(isDark(black)).toBe(true);
  expect(isDark([...black, 0, 90, 0, 255])).toBe(false);
});

test("a film never asks for a picture", async () => {
  for (const film of [youtubeFilms[0], openFilms[0]]) {
    await expect(getSmallPicture(film)).rejects.toThrow();
    await expect(getFullPicture(film)).rejects.toThrow();
  }
});

test("the player comes from the address without cookies, and starts without sound", () => {
  const address = new URL(getPlayerAddress("HggWKlZv9yk", "https://example.com"));
  expect(address.host).toBe("www.youtube-nocookie.com");
  expect(address.pathname).toBe("/embed/HggWKlZv9yk");
  expect(Object.fromEntries(address.searchParams)).toMatchObject({
    mute: "1",
    controls: "0",
    fs: "0",
    iv_load_policy: "3",
    rel: "0",
    playsinline: "1",
  });
});

test("the player tells if its film plays", () => {
  expect(readMessage('{"event":"onStateChange","info":1}')).toBe("plays");
  expect(readMessage('{"event":"infoDelivery","info":{"playerState":1}}')).toBe("plays");
  expect(readMessage('{"event":"onStateChange","info":0}')).toBe("is-dead");
  expect(readMessage('{"event":"onError","info":150}')).toBe("is-dead");
  expect(readMessage('{"event":"onStateChange","info":3}')).toBe(null);
  expect(
    readMessage('{"event":"infoDelivery","info":{"progressState":{"isAtLiveHead":false}}}'),
  ).toBe("is-behind");
  expect(
    readMessage('{"event":"infoDelivery","info":{"progressState":{"isAtLiveHead":true}}}'),
  ).toBe(null);
  expect(readMessage('{"event":"onReady"}')).toBe(null);
  expect(readMessage("not for us")).toBe(null);
  expect(readMessage("null")).toBe(null);
});
