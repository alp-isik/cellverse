// The water near the exact place from OpenStreetMap (osm-water.js): which tags count, and the
// distances and areas from an Overpass answer.

import { describe, expect, it } from "vitest";
import { getWaterKindOfTags, makeWaterFacts, makeWaterQuery } from "../src/background/world/osm-water.js";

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
    const lake = makeSquare({ natural: "water" }, PLACE.latitude + 2 * ONE_KM, PLACE.longitude - ONE_KM, ONE_KM);
    const facts = makeWaterFacts([lake], PLACE.latitude, PLACE.longitude);
    expect(facts.lakeKm).toBeCloseTo(2, 1);
    expect(facts.seaKm).toBe(Infinity);
    expect(facts.riverKm).toBe(Infinity);
  });

  it("leaves out a lake smaller than 0.25 km2", () => {
    // About 0.3 km by 0.3 km: 0.09 km2.
    const pond = makeSquare({ natural: "water" }, PLACE.latitude + ONE_KM, PLACE.longitude, 0.3 * ONE_KM);
    expect(makeWaterFacts([pond], PLACE.latitude, PLACE.longitude).lakeKm).toBe(Infinity);
  });

  it("counts a lake cut by the box, because its size is not known", () => {
    const cutLake = { type: "way", tags: { natural: "water" }, geometry: [{ lat: 60.01, lon: 10 }, null, { lat: 60.01, lon: 10.01 }] };
    expect(makeWaterFacts([cutLake], PLACE.latitude, PLACE.longitude).lakeKm).toBeCloseTo(1.1, 1);
  });

  it("measures the coastline of the sea", () => {
    const coast = { type: "way", tags: { natural: "coastline" }, geometry: [{ lat: 59.9, lon: 9.9 }, { lat: 59.9, lon: 10.1 }] };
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
