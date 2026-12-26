// The lists of the plain road cameras, one for each source: what the app needs of each row.
import { describe, expect, it } from "vitest";
import { CAMERAS_OF_FINLAND } from "../src/cameras/finland/finland.js";
import { CAMERAS_OF_AMERICA } from "../src/cameras/america/america.js";
import americanRivers from "../src/cameras/roads/american-rivers.json";
import austin from "../src/cameras/roads/austin.json";
import britishColumbia from "../src/cameras/roads/british-columbia.json";
import finland from "../src/cameras/roads/finland.json";
import iceland from "../src/cameras/roads/iceland.json";
import iowa from "../src/cameras/roads/iowa.json";
import buoys from "../src/cameras/roads/buoys.json";
import surrey from "../src/cameras/roads/surrey.json";
import singapore from "../src/cameras/roads/singapore.json";
import calgary from "../src/cameras/roads/calgary.json";
import california from "../src/cameras/roads/california.json";
import ohio from "../src/cameras/roads/ohio.json";
import seattle from "../src/cameras/roads/seattle.json";
import ontario from "../src/cameras/roads/ontario.json";
import oregon from "../src/cameras/roads/oregon.json";
import malaga from "../src/cameras/roads/malaga.json";
import newSouthWales from "../src/cameras/roads/new-south-wales.json";
import spain from "../src/cameras/roads/spain.json";
import taiwan from "../src/cameras/roads/taiwan.json";
import keelung from "../src/cameras/roads/keelung.json";
import toronto from "../src/cameras/roads/toronto.json";
import newfoundland from "../src/cameras/roads/newfoundland.json";
import london from "../src/cameras/roads/london.json";
import luxembourg from "../src/cameras/roads/luxembourg.json";
import biscay from "../src/cameras/roads/biscay.json";
import catalonia from "../src/cameras/roads/catalonia.json";
import lyon from "../src/cameras/roads/lyon.json";
import brenner from "../src/cameras/roads/brenner.json";
import vigo from "../src/cameras/roads/vigo.json";
import vitoria from "../src/cameras/roads/vitoria.json";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { CAMERAS_OF_ICELAND } from "../src/cameras/world/iceland.js";
import { getRoadPictures } from "../src/cameras/roads/roads.js";
import { MOST_ON_A_SPOT, findSpots } from "../tools/road-rows.js";

describe.each([
  {
    country: "Finland",
    list: "finland",
    rows: finland,
    id: /^C\d{7}$/,
    road: /road \d|^looking /,
    chosen: CAMERAS_OF_FINLAND,
    south: 59.7,
    north: 70.1,
    west: 19.3,
    east: 31.6,
  },
  {
    country: "Iceland",
    list: "iceland",
    rows: iceland,
    id: /^[a-z_-]+_\d$/,
    road: /road \d|^looking /,
    chosen: CAMERAS_OF_ICELAND,
    south: 63.3,
    north: 66.6,
    west: -24.6,
    east: -13.4,
  },
  {
    country: "British Columbia",
    list: "british-columbia",
    rows: britishColumbia,
    id: /^\d+$/,
    road: /highway|looking|Road|Ferry|Lake$/,
    chosen: CAMERAS_OF_THE_WORLD,
    south: 48.3,
    north: 60.1,
    west: -139.1,
    east: -114,
  },
  {
    country: "Iowa",
    list: "iowa",
    rows: iowa,
    id: /^(metro|rural|rwis)\/[\w-]+\.jpe?g$/,
    road: /, mile \d| at /,
    chosen: CAMERAS_OF_THE_WORLD,
    south: 40.3,
    north: 43.6,
    west: -96.7,
    east: -90.1,
  },
  {
    country: "Austin",
    list: "austin",
    rows: austin,
    id: /^\d+$/,
    road: /^[\w./ -]+$/,
    chosen: CAMERAS_OF_THE_WORLD,
    south: 30,
    north: 30.6,
    west: -98.1,
    east: -97.4,
  },
  {
    country: "California",
    list: "california",
    rows: california,
    id: /^d\d+\/[a-z0-9]+$/,
    road: /^(I|US)-\d|^Highway \d/,
    south: 32.5,
    north: 42.1,
    west: -124.5,
    east: -114.1,
    chosen: CAMERAS_OF_THE_WORLD,
  },
  {
    country: "Taiwan",
    list: "taiwan",
    rows: taiwan,
    id: /^0[1-8]\/[\w+()-]+$/,
    road: /^((Highway|Freeway) \d+[A-G]?, )?km \d+$/,
    south: 21.8,
    north: 25.4,
    west: 119.9,
    east: 122.1,
    chosen: CAMERAS_OF_THE_WORLD,
  },
  {
    country: "Keelung",
    list: "keelung",
    rows: keelung,
    least: 15,
    id: /^[0-9a-f]{8}$/,
    road: /Road|Street/,
    south: 25,
    north: 25.2,
    west: 121.6,
    east: 121.9,
    chosen: CAMERAS_OF_THE_WORLD,
  },
  {
    country: "Singapore",
    list: "singapore",
    rows: singapore,
    least: 7,
    id: /^\d{4}$/,
    road: /^[A-Z].{5,}/,
    south: 1.2,
    north: 1.5,
    west: 103.6,
    east: 104.1,
    chosen: CAMERAS_OF_THE_WORLD,
  },
  {
    country: "Toronto",
    list: "toronto",
    rows: toronto,
    id: /^\d{4}$/,
    road: / at /,
    south: 43.5,
    north: 43.9,
    west: -79.7,
    east: -79.1,
    chosen: CAMERAS_OF_THE_WORLD,
  },
  {
    country: "Newfoundland and Labrador",
    list: "newfoundland",
    rows: newfoundland,
    least: 40,
    id: /^[a-z]+(_amec)?$/,
    road: /^(highway camera|Trans-Labrador Highway)$/,
    south: 46.6,
    north: 53.7,
    west: -66.9,
    east: -52.6,
    chosen: CAMERAS_OF_THE_WORLD,
  },
  {
    country: "Oregon",
    list: "oregon",
    rows: oregon,
    id: /_pid\d+\.jpg$/i,
    road: /^[\w(].{3,}/,
    south: 41.9,
    north: 46.3,
    west: -124.6,
    east: -116.8,
    chosen: CAMERAS_OF_THE_WORLD,
  },
  {
    country: "Ohio",
    list: "ohio",
    rows: ohio,
    id: /^\w+\/[\w. &-]+\.jpg$/i,
    road: /^[A-Z\d].{3,}/,
    south: 38.3,
    north: 42.1,
    west: -84.9,
    east: -80.4,
    chosen: CAMERAS_OF_THE_WORLD,
  },
  {
    country: "Seattle",
    list: "seattle",
    rows: seattle,
    id: /^[\w-]+\.jpg$/,
    road: /^[\w /()-]{5,}$/,
    south: 47.4,
    north: 47.8,
    west: -122.5,
    east: -122.2,
    chosen: CAMERAS_OF_THE_WORLD,
  },
  {
    country: "Ontario",
    list: "ontario",
    rows: ontario,
    id: /^\d+$/,
    road: /^[\w(].{2,}/,
    south: 41.9,
    north: 51.6,
    west: -95.3,
    east: -74.3,
    chosen: CAMERAS_OF_THE_WORLD,
  },
  {
    country: "the rivers of the United States",
    list: "american-rivers",
    rows: americanRivers,
    id: /^[A-Z]{2}_[\w-]+$/,
    road: /^[A-Z\d].{3,}/,
    south: 18.9,
    north: 71.4,
    west: -168,
    east: -66.9,
    chosen: [...CAMERAS_OF_THE_WORLD, ...CAMERAS_OF_AMERICA],
  },
  {
    country: "the oceans",
    list: "buoys",
    rows: buoys,
    least: 50,
    id: /^\d{5}$/,
    road: /^buoy \d{5}, .{5,}/,
    south: 14,
    north: 58,
    west: -172.2,
    east: -46,
    chosen: CAMERAS_OF_THE_WORLD,
  },
  {
    country: "Spain",
    list: "spain",
    rows: spain,
    id: /^\d+$/,
    road: /^[A-Z][\w.-]+, km \d+$/,
    south: 35.8,
    north: 43.8,
    west: -9.3,
    east: 4.4,
    chosen: CAMERAS_OF_THE_WORLD,
  },
  {
    country: "Málaga",
    list: "malaga",
    rows: malaga,
    least: 30,
    id: /^TV-\d+$/,
    road: /^[\p{L}\d]/u,
    south: 36.6,
    north: 36.8,
    west: -4.6,
    east: -4.3,
    chosen: CAMERAS_OF_THE_WORLD,
  },
  {
    country: "New South Wales",
    list: "new-south-wales",
    rows: newSouthWales,
    id: /^[\w-]+$/,
    road: /^[\w' /(),-]+$/,
    south: -37.6,
    north: -28.1,
    west: 141,
    east: 153.7,
    chosen: CAMERAS_OF_THE_WORLD,
  },
  {
    country: "Calgary",
    list: "calgary",
    rows: calgary,
    id: /^\d+$/,
    road: / at /,
    south: 50.8,
    north: 51.3,
    west: -114.4,
    east: -113.8,
    chosen: CAMERAS_OF_THE_WORLD,
  },
  {
    country: "Surrey",
    list: "surrey",
    rows: surrey,
    least: 80,
    id: /^TMCNVR\d\d\/enc_[\w-]+$/,
    road: /^[A-Z\d].{4,}/,
    south: 49,
    north: 49.23,
    west: -122.93,
    east: -122.67,
    chosen: CAMERAS_OF_THE_WORLD,
  },
  {
    country: "London",
    list: "london",
    rows: london,
    id: /^0000[12]\.\d{5}$/,
    road: /^[\w].{3,}$/,
    south: 51.3,
    north: 51.7,
    west: -0.5,
    east: 0.3,
    chosen: CAMERAS_OF_THE_WORLD,
  },
  {
    country: "Luxembourg",
    list: "luxembourg",
    rows: luxembourg,
    least: 70,
    id: /^\d+$/,
    road: /^Motorway A\d+$/,
    south: 49.4,
    north: 50.2,
    west: 5.7,
    east: 6.6,
    chosen: CAMERAS_OF_THE_WORLD,
  },
  {
    country: "Biscay",
    list: "biscay",
    rows: biscay,
    least: 40,
    id: /^\d+$/,
    road: /^(A|AP|N|BI)-\d+/,
    south: 43.1,
    north: 43.5,
    west: -3.2,
    east: -2.4,
    chosen: CAMERAS_OF_THE_WORLD,
  },
  {
    country: "Catalonia",
    list: "catalonia",
    rows: catalonia,
    least: 20,
    id: /^[ns]c\d+$/,
    road: /^Road [A-Z]+-\d+, km \d+$/,
    south: 41.2,
    north: 41.7,
    west: 0.4,
    east: 2.4,
    chosen: CAMERAS_OF_THE_WORLD,
  },
  {
    country: "Lyon",
    list: "lyon",
    rows: lyon,
    least: 10,
    id: /^CW[A-Z0-9]+$/,
    road: /^[A-Z].{3,}$/,
    south: 45.7,
    north: 45.8,
    west: 4.7,
    east: 5,
    chosen: CAMERAS_OF_THE_WORLD,
  },
  {
    country: "the Brenner motorway",
    list: "brenner",
    rows: brenner,
    least: 10,
    id: /^km\d+$/,
    road: /^Brenner motorway A22, km \d+$/,
    south: 44.6,
    north: 47.1,
    west: 10.7,
    east: 11.6,
    chosen: CAMERAS_OF_THE_WORLD,
  },
  {
    country: "Vigo",
    list: "vigo",
    rows: vigo,
    least: 50,
    id: /^\d{2,3}$/,
    road: /^[A-Z].{3,}$/,
    south: 42.1,
    north: 42.3,
    west: -8.8,
    east: -8.6,
    chosen: CAMERAS_OF_THE_WORLD,
  },
  {
    country: "Vitoria-Gasteiz",
    list: "vitoria",
    rows: vitoria,
    least: 35,
    id: /^CM\d{2}(_ROI_\d)?$/,
    road: /^[A-Z][^#]{3,}$/,
    south: 42.8,
    north: 42.9,
    west: -2.8,
    east: -2.6,
    chosen: CAMERAS_OF_THE_WORLD,
  },
])("the road cameras of $country", ({ rows, least = 100, ...rest }) => {
  const { list, id, road, chosen, south, north, west, east } = rest;
  it("each have an id for the picture, a name, a spot and a place in the country", () => {
    expect(rows.length).toBeGreaterThan(least);
    for (const [row, name, spot, latitude, longitude] of rows) {
      expect(row).toMatch(id);
      expect(name.trim(), row).not.toBe("");
      expect(spot, row).toMatch(road);
      expect(spot, row).not.toMatch(/undefined|null/);
      expect(latitude > south && latitude < north, row).toBe(true);
      expect(longitude > west && longitude < east, row).toBe(true);
    }
  });

  it("each have an id of their own", () => {
    expect(new Set(rows.map(([row]) => row)).size).toBe(rows.length);
  });

  it("share a dot with 5 others at most, and each one has a dot or shares one", () => {
    const spots = findSpots(chosen, rows);
    expect(Math.max(...spots.map(({ here }) => here.length))).toBeLessThanOrEqual(MOST_ON_A_SPOT);
    const lost = rows.filter((_, i) => !spots[i].hasDot && spots[i].here.length === 1);
    expect(lost).toEqual([]);
  });

  it("are none of the chosen cameras", () => {
    const pictures = new Set(chosen.map(({ fullPicture, view }) => fullPicture ?? view));
    const twice = rows.filter(
      (row) => pictures.has(row[0]) || pictures.has(getRoadPictures(list, row).fullPicture),
    );
    expect(twice).toEqual([]);
  });
});
