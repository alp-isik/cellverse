import { expect, test } from "vitest";
import { createCameras, loadCameras } from "../src/cameras/cameras.js";
import { FILMS } from "../src/films/films.js";
import { getPlayerAddress, readMessage } from "../src/films/player.js";
import page from "../index.html?raw";
import { getFullPicture, getSmallPicture } from "../src/data/camera-pictures.js";

test("no film has the address of a camera or of another film", async () => {
  const cameras = await loadCameras();
  expect(FILMS.filter(({ id }) => cameras.findByAddress(id) !== null)).toEqual([]);
  expect(new Set(FILMS.map(({ id }) => id)).size).toBe(FILMS.length);
  expect(new Set(FILMS.map(({ youtube }) => youtube)).size).toBe(FILMS.length);
});

test("one place has one film, so no dot hides another", () => {
  FILMS.forEach((film, index) => {
    const { km } = createCameras(FILMS).findNearest(film, (other) => other !== index);
    expect(km).toBeGreaterThan(15);
  });
});

test("each film has a clock, a place and a link to YouTube", () => {
  for (const { zone, latitude, longitude, youtube, source } of FILMS) {
    expect(() => new Intl.DateTimeFormat("en", { timeZone: zone })).not.toThrow();
    expect(Math.abs(latitude)).toBeLessThan(90);
    expect(Math.abs(longitude)).toBeLessThan(180);
    expect(youtube).toMatch(/^[\w-]{11}$/);
    expect(source.link).toBe(`https://www.youtube.com/watch?v=${youtube}`);
  }
});

test("a film never asks for a picture", async () => {
  await expect(getSmallPicture(FILMS[0])).rejects.toThrow();
  await expect(getFullPicture(FILMS[0])).rejects.toThrow();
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

test("the question before the first film starts on a button, and its links leave the app open", () => {
  const [question] = page.match(/<dialog id="youtube-question"[^]*?<\/dialog>/);
  expect(question).toMatch(/<button[^>]* autofocus/);
  const links = question.match(/<a [^>]*>/g);
  expect(links).toHaveLength(2);
  for (const link of links) {
    expect(link).toContain('target="_blank"');
  }
});
