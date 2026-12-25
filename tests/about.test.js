import { expect, it } from "vitest";
import { loadCameras } from "../src/cameras/cameras.js";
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
