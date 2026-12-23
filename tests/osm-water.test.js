// @vitest-environment jsdom
// The water near the exact place from OpenStreetMap (osm-water.js): which tags count, and the
// distances and areas from an Overpass answer.

import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getOsmWaterAt,
  getWaterKindOfTags,
  makeWaterFacts,
  makeWaterQuery,
} from "../src/place/osm-water.js";

// A place at 60 degrees north: a degree of longitude is half as long as a degree of latitude there.
const PLACE = { latitude: 60, longitude: 10 };
// 0.009 degrees of latitude is about 1 km.
const ONE_KM = 0.009;

// A closed square way of water, from its south west corner, size in degrees of latitude.
function makeSquare(tags, south, west, size) {
  const east = west + 2 * size;
  const north = south + size;
  const geometry = [
    { lat: south, lon: west },
    { lat: south, lon: east },
    { lat: north, lon: east },
    { lat: north, lon: west },
    { lat: south, lon: west },
  ];
  return { type: "way", tags, geometry };
}

describe("getWaterKindOfTags", () => {
  it("knows the coastline, a lake, a reservoir and the area of a river", () => {
    expect(getWaterKindOfTags({ natural: "coastline" })).toBe("sea");
    expect(getWaterKindOfTags({ natural: "water" })).toBe("lake");
    expect(getWaterKindOfTags({ natural: "water", water: "reservoir" })).toBe("lake");
    expect(getWaterKindOfTags({ natural: "water", water: "river" })).toBe("river");
    expect(getWaterKindOfTags({ waterway: "riverbank" })).toBe("river");
  });

  it("leaves out ponds, basins and canals", () => {
    expect(getWaterKindOfTags({ natural: "water", water: "pond" })).toBe(null);
    expect(getWaterKindOfTags({ natural: "water", water: "basin" })).toBe(null);
    expect(getWaterKindOfTags({ natural: "water", water: "canal" })).toBe(null);
  });
});

describe("makeWaterFacts", () => {
  it("measures the distance from the place to the nearest shore", () => {
    // A lake of about 1 km by 1 km, its south shore 2 km north of the place.
    const lake = makeSquare(
      { natural: "water" },
      PLACE.latitude + 2 * ONE_KM,
      PLACE.longitude - ONE_KM,
      ONE_KM,
    );
    const facts = makeWaterFacts([lake], PLACE.latitude, PLACE.longitude);
    expect(facts.lakeKm).toBeCloseTo(2, 1);
    expect(facts.seaKm).toBe(Infinity);
    expect(facts.riverKm).toBe(Infinity);
  });

  it("leaves out a lake smaller than 0.25 km2", () => {
    // About 0.3 km by 0.3 km: 0.09 km2.
    const pond = makeSquare(
      { natural: "water" },
      PLACE.latitude + ONE_KM,
      PLACE.longitude,
      0.3 * ONE_KM,
    );
    expect(makeWaterFacts([pond], PLACE.latitude, PLACE.longitude).lakeKm).toBe(Infinity);
  });

  it("counts a lake cut by the box, because its size is not known", () => {
    const cutLake = {
      type: "way",
      tags: { natural: "water" },
      geometry: [{ lat: 60.01, lon: 10 }, null, { lat: 60.01, lon: 10.01 }],
    };
    expect(makeWaterFacts([cutLake], PLACE.latitude, PLACE.longitude).lakeKm).toBeCloseTo(1.1, 1);
  });

  // Taveuni in Fiji lies on the line where the longitude goes from 180 to -180.
  it("measures across the date line, from both sides", () => {
    const makeCoast = (lon) => ({
      type: "way",
      tags: { natural: "coastline" },
      geometry: [
        { lat: -16.9, lon },
        { lat: -16.7, lon },
      ],
    });
    // 0.02 degrees of longitude is 2.1 km there.
    expect(makeWaterFacts([makeCoast(-179.99)], -16.8, 179.99).seaKm).toBeCloseTo(2.13, 1);
    expect(makeWaterFacts([makeCoast(179.99)], -16.8, -179.99).seaKm).toBeCloseTo(2.13, 1);
  });

  it("measures the coastline of the sea", () => {
    const coast = {
      type: "way",
      tags: { natural: "coastline" },
      geometry: [
        { lat: 59.9, lon: 9.9 },
        { lat: 59.9, lon: 10.1 },
      ],
    };
    expect(makeWaterFacts([coast], PLACE.latitude, PLACE.longitude).seaKm).toBeCloseTo(11.1, 1);
  });
});

describe("makeWaterQuery", () => {
  it("asks for the coastline, the water and the riverbanks around the point", () => {
    const query = makeWaterQuery(PLACE.latitude, PLACE.longitude);
    // 6 km is 0.054 degrees of latitude, and twice that in longitude at 60 degrees north.
    expect(query).toContain('way["natural"="coastline"](59.94604,9.89209,60.05396,10.10791)');
    expect(query).toContain('nwr["natural"="water"](59.97302,9.94604,60.02698,10.05396)');
    expect(query).toContain("out geom(59.94604,9.89209,60.05396,10.10791)");
  });
});

// Every box of a query, as numbers.
function getBoxes(query) {
  return [...query.matchAll(/\((-?[\d.]+(?:,-?[\d.]+){3})\)/g)].map(([, box]) =>
    box.split(",").map(Number),
  );
}

describe("the boxes at the edges of the map", () => {
  const isOnMap = ([south, west, north, east]) =>
    south >= -90 && north <= 90 && west >= -180 && east <= 180 && south < north && west < east;

  it.each([
    ["west of the date line", -16.8, 179.99],
    ["east of the date line", -16.8, -179.99],
    ["on the date line", -16.8, 180],
    ["at the North Pole", 90, 0],
    ["at the South Pole", -90, 180],
  ])("stay on the map %s", (_, latitude, longitude) => {
    const boxes = getBoxes(makeWaterQuery(latitude, longitude));
    expect(boxes.length).toBeGreaterThanOrEqual(4);
    expect(boxes.filter((box) => !isOnMap(box))).toEqual([]);
  });

  it("are two at the date line, one for each side, and the answer has the shapes of both", () => {
    const query = makeWaterQuery(-16.8, 179.99);
    // 6 km is 0.05636 degrees of longitude there, and 3 km is half of that.
    const [west, east] = [
      "-16.85396,179.93364,-16.74604,180.00000",
      "-16.85396,-180.00000,-16.74604,-179.95364",
    ];
    for (const box of [west, east]) {
      expect(query).toContain(`way["natural"="coastline"](${box});`);
      expect(query).toContain(`out geom(${box});`);
    }
    expect(query).toContain('nwr["natural"="water"](-16.82698,-180.00000,-16.77302,-179.98182);');
  });
});

describe("getOsmWaterAt", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // Starts the request for a place, and waits until its answer is handled. Returns the fetch stub.
  async function askAt(latitude, longitude, answer) {
    const fetchStub = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(answer) });
    vi.stubGlobal("fetch", fetchStub);
    expect(getOsmWaterAt(latitude, longitude)).toBe(null);
    await vi.waitFor(() => expect(fetchStub).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 0));
    return fetchStub;
  }

  it("sends the place rounded to about 100 m, not the exact place", async () => {
    const fetchStub = await askAt(59.912345, 10.754321, { elements: [] });
    const sentQuery = fetchStub.mock.calls[0][1].body.get("data");
    expect(sentQuery).toBe(makeWaterQuery(59.912, 10.754));
  });

  it("does not take the answer of a busy server for a place with no water", async () => {
    await askAt(60.4, 5.3, { remark: "runtime error: Query timed out in query", elements: [] });
    expect(getOsmWaterAt(60.4, 5.3)).toBe(null);
    expect(Object.keys(localStorage).some((key) => key.includes("60.400,5.300"))).toBe(false);
  });

  it("asks the next server at once when the first one fails", async () => {
    const fetchStub = vi
      .fn()
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValue({ ok: true, json: () => Promise.resolve({ elements: [] }) });
    vi.stubGlobal("fetch", fetchStub);

    expect(getOsmWaterAt(62, 10)).toBe(null);
    await vi.waitFor(() =>
      expect(getOsmWaterAt(62, 10)).toEqual({
        seaKm: Infinity,
        lakeKm: Infinity,
        riverKm: Infinity,
      }),
    );
    const askedUrls = fetchStub.mock.calls.map((call) => call[0]);
    expect(askedUrls).toHaveLength(2);
    expect(askedUrls[0]).not.toBe(askedUrls[1]);
  });

  it("waits before it asks again when every server failed", async () => {
    const fetchStub = vi.fn().mockResolvedValue({ ok: false });
    vi.stubGlobal("fetch", fetchStub);

    getOsmWaterAt(63, 11);
    await vi.waitFor(() => expect(fetchStub).toHaveBeenCalledTimes(2));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(getOsmWaterAt(63, 11)).toBe(null);
    expect(fetchStub).toHaveBeenCalledTimes(2);
  });

  it("reads a saved answer back, with null for none near", () => {
    localStorage.setItem(
      "pixel-window osm water 59.665,10.795",
      '{"version":1,"seaKm":8.4,"lakeKm":2.75,"riverKm":null}',
    );
    expect(getOsmWaterAt(59.665, 10.795)).toEqual({ seaKm: 8.4, lakeKm: 2.75, riverKm: Infinity });
  });

  it("asks again for a saved answer with a distance that is not a number", async () => {
    localStorage.setItem(
      "pixel-window osm water 61.000,9.000",
      '{"version":1,"seaKm":"far","lakeKm":0.5,"riverKm":null}',
    );
    const fetchStub = await askAt(61, 9, { elements: [] });
    expect(fetchStub).toHaveBeenCalled();
  });
});
