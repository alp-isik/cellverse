// @vitest-environment jsdom
// What people and search engines see of a link to the page: the tags in index.html, and the page for a wrong address
// (public/404.html). The address stands in several places, so they are checked against the link in the README.

import { existsSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

const readPage = (file) => new DOMParser().parseFromString(readFileSync(file, "utf8"), "text/html");

const readme = readFileSync("README.md", "utf8");
const ADDRESS = readme.match(/\*\*Live:\*\* \[.+?\]\((.+?)\)/)[1];
const page = readPage("index.html");
const getTag = (selector) => page.querySelector(selector)?.getAttribute("content");

// The size stands after the marker of the first frame of a JPEG file.
function getJpegSize(file) {
  const bytes = readFileSync(file);
  let at = 2;
  while (bytes[at + 1] < 0xc0 || bytes[at + 1] > 0xc2) {
    at += 2 + bytes.readUInt16BE(at + 2);
  }
  return { width: bytes.readUInt16BE(at + 7), height: bytes.readUInt16BE(at + 5) };
}

// The file in public/ that an address of the page leads to.
const getPublicFile = (address) => address.replace(new URL(ADDRESS).pathname, "public/");

describe("a link to the page", () => {
  test("says what the page is, in the words of the README", () => {
    const words = getTag("meta[name=description]");
    expect(words).toBeTruthy();
    expect(readme).toContain(words);
    expect(getTag("meta[property='og:description']")).toBe(words);
    expect(getTag("meta[property='og:title']")).toBe(page.title);
    expect(getTag("meta[property='og:type']")).toBe("website");
  });

  test("has one address", () => {
    expect(page.querySelector("link[rel=canonical]")?.getAttribute("href")).toBe(ADDRESS);
    expect(getTag("meta[property='og:url']")).toBe(ADDRESS);
  });

  test("has a picture of 1200 x 630 at a full address", () => {
    const image = getTag("meta[property='og:image']");
    expect(image?.startsWith(ADDRESS)).toBe(true);
    expect(getJpegSize(image.replace(ADDRESS, "public/"))).toEqual({ width: 1200, height: 630 });
  });
});

describe("the page for a wrong address", () => {
  test("leads back, and finds its picture and its font from any folder", () => {
    const notFound = readPage("public/404.html");
    const home = new URL(ADDRESS).pathname;
    expect(notFound.querySelector("a").getAttribute("href")).toBe(home);
    const image = notFound.querySelector("img").getAttribute("src");
    expect(image.startsWith(home)).toBe(true);
    expect(existsSync(getPublicFile(image))).toBe(true);
    const [, font] = notFound.querySelector("style").textContent.match(/url\("(.+?)"\)/);
    expect(existsSync(getPublicFile(font))).toBe(true);
  });
});
