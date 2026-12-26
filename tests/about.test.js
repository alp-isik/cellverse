import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { loadCameras } from "../src/cameras/cameras.js";
import globePage from "../index.html?raw";
import sources from "../docs/sources.md?raw";
import page from "../src/screen/about/about.html?raw";
import { listSources } from "../src/screen/about/sources.js";

it("names every source of a camera once, with its license and both links", async () => {
  const { all } = await loadCameras();
  const sources = listSources(all);
  const names = sources.map(({ name }) => name);
  expect(new Set(names).size).toBe(names.length);
  expect(new Set(names)).toEqual(new Set(all.map(({ source }) => source.name)));
  for (const { link, license, licenseLink } of sources) {
    expect(link).toMatch(/^https:/);
    expect(license).not.toBe("");
    expect(licenseLink).toMatch(/^https:/);
  }
});

it("has a picture file for each picture of the story, with its size and its words", () => {
  const pictures = page.match(/<img[^>]*>/g);
  expect(pictures.length).toBeGreaterThan(0);
  for (const picture of pictures) {
    const [, file] = picture.match(/src="\.\/([^"]+)"/);
    expect(existsSync(new URL(`../public/${file}`, import.meta.url)), file).toBe(true);
    expect(picture).toMatch(/alt="[^"]+"/);
    expect(picture).toMatch(/width="\d+"\s+height="\d+"/);
    expect(picture).toContain('loading="lazy"');
  }
});

it("names the year of the finest land as its service does, at each place", () => {
  // The words of the layer s2cloudless_3857 in the list of layers of tiles.maps.eox.at.
  for (const text of [globePage, page, sources]) {
    const credit = text.replace(/\s+/g, " ").match(/modified Copernicus Sentinel data ([^|<.]*)/);
    expect(credit[1].trim()).toBe("2016");
  }
});
