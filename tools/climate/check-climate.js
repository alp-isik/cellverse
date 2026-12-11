// Checks the climate tiles against the climate study (see tools/climate/README.md): for each place of
// study-places.json it reads the tile the way the page does, with the height of the place from the land
// files, and prints the 12 months next to the saved numbers. The gate: for each place with a saved
// climate, the same seasons, weather kinds, beach trees, mild winter and rainforest as the page's rules
// give with the saved numbers, and the temperatures within 0.5 °C (not for a model climate). A winter
// month may flip when its snow days are near the limit of 1 day (SNOW_DAY_MARGIN), or when the place is
// in acceptedSeasonDifferences (study-places.json, with the reason): each such month is reported.
// Also: the study's snowy months have 1 snow day or more, and the places with no snow get no snow
// weather.
// Run: node tools/climate/check-climate.js [folder of the tiles, default public/climate]

const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const { pathToFileURL } = require("url");

const PROJECT_DIR = path.resolve(__dirname, "..", "..");
const STUDY = JSON.parse(fs.readFileSync(path.join(__dirname, "study-places.json"), "utf8"));
const MAX_TEMPERATURE_ERROR = 0.5;
// A winter month that flips is a near miss when its snow days are this close to the limit of 1 day.
const SNOW_DAY_MARGIN = 0.5;
const WEATHER_KINDS = ["clear", "cloudy", "overcast", "fog", "rain", "storm", "snow", "hail"];
const SEASON_LETTERS = { summer: "S", autumn: "a", winter: "W", spring: "p" };

// The bytes of a greyscale PNG with 8 bits per pixel, as the Python tools write it: each row stored as
// it is (filter 0) or as its difference to the row above (filter 2).
function readGreyPng(file) {
  const png = fs.readFileSync(file);
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  const parts = [];
  for (let at = 8; at < png.length;) {
    const length = png.readUInt32BE(at);
    if (png.toString("latin1", at + 4, at + 8) === "IDAT") {
      parts.push(png.subarray(at + 8, at + 8 + length));
    }
    at += length + 12;
  }
  const rows = zlib.inflateSync(Buffer.concat(parts));
  const bytes = new Uint8Array(width * height);
  for (let row = 0; row < height; row++) {
    const filter = rows[row * (width + 1)];
    for (let column = 0; column < width; column++) {
      const value = rows[row * (width + 1) + 1 + column];
      const above = row > 0 ? bytes[(row - 1) * width + column] : 0;
      if (filter === 0) {
        bytes[row * width + column] = value;
      } else if (filter === 2) {
        bytes[row * width + column] = (value + above) & 255;
      } else {
        throw new Error(`${file}: PNG filter ${filter} is not read here`);
      }
    }
  }
  return bytes;
}

// The page's facts for a climate: the letters of its seasons, and its weather kinds and trees.
function getFacts(rules, climate) {
  const { monthTemperatures, monthSnowDays, monthRain } = climate;
  return {
    seasons: rules
      .pickSeasonOfEachMonth(monthTemperatures, monthSnowDays)
      .map((season) => SEASON_LETTERS[season])
      .join(""),
    weather: WEATHER_KINDS.filter((kind) =>
      rules.isWeatherPossibleWith(monthTemperatures, kind, monthSnowDays),
    ).join(","),
    beachTrees: rules.getBeachTreesWith(monthTemperatures, monthRain),
    mildWinter: String(rules.isMildWinterWith(monthTemperatures)),
    rainforest: String(rules.isRainforestWith(monthTemperatures, monthRain)),
  };
}

// The months where 2 strings of season letters differ, from 1 (January).
function getDifferentMonths(seasons, otherSeasons) {
  const months = [];
  for (let month = 0; month < 12; month++) {
    if (seasons[month] !== otherSeasons[month]) {
      months.push(month + 1);
    }
  }
  return months;
}

// True when every month where the seasons differ is winter in one of them only.
function isWinterFlipOnly(seasons, otherSeasons, months) {
  return months.every(
    (month) => (seasons[month - 1] === "W") !== (otherSeasons[month - 1] === "W"),
  );
}

function formatMonths(numbers) {
  return numbers.map((number) => number.toFixed(1).padStart(5)).join("");
}

async function main() {
  const tileDir = path.resolve(process.argv[2] || path.join(PROJECT_DIR, "public", "climate"));
  const importSource = (file) => import(pathToFileURL(path.join(PROJECT_DIR, "src", file)));
  const grid = await importSource("place/climate-grid.js");
  const land = await importSource("place/land.js");
  const rules = await importSource("place/climate.js");

  const failures = [];
  const notes = [];
  for (const [name, [latitude, longitude]] of Object.entries(STUDY.places)) {
    const block = land.getBlockName(latitude, longitude);
    const tile = readGreyPng(path.join(tileDir, block + ".png"));
    const { row, column } = grid.getNearestPoint(latitude, longitude);
    const point = grid.readClimatePoint(tile, row, column);
    const landBytes = readGreyPng(path.join(PROJECT_DIR, "public", "land", block + ".png"));
    const cell = land.getCellOfPlace(latitude, longitude);
    // The land files have 5 layers of 200 x 200 cells. The height is the last one (see land.js).
    const placeHeight = land.makeLandFacts(
      [0, 1, 2, 3, 4].map((layer) => landBytes[layer * 40000 + cell.row * 200 + cell.column]),
    ).heightM;
    const climate = grid.getClimateAtHeight(point, placeHeight);
    const facts = getFacts(rules, climate);
    console.log(`${name} (point ${point.heightM} m, place ${placeHeight} m)`);
    console.log(`  grid   ${facts.seasons}  ${facts.weather}  ${facts.beachTrees}`);
    console.log(`  T      ${formatMonths(climate.monthTemperatures)}`);
    console.log(`  snow   ${formatMonths(climate.monthSnowDays)}`);
    console.log(`  rain   ${formatMonths(climate.monthRain)}`);

    const saved = STUDY.savedClimates[name];
    if (saved !== undefined) {
      const savedClimate = {
        monthTemperatures: saved.temperatures,
        monthSnowDays: saved.snowDays,
        monthRain: saved.rain,
      };
      const savedFacts = getFacts(rules, savedClimate);
      console.log(
        `  saved  ${savedFacts.seasons}  ${savedFacts.weather}  ${savedFacts.beachTrees}`,
      );
      console.log(`  T      ${formatMonths(saved.temperatures)}`);
      console.log(`  snow   ${formatMonths(saved.snowDays)}`);
      for (const [fact, value] of Object.entries(savedFacts)) {
        if (facts[fact] === value) {
          continue;
        }
        const difference = `${name}: ${fact} ${facts[fact]}, saved ${value}`;
        if (fact !== "seasons") {
          failures.push(difference);
          continue;
        }
        const months = getDifferentMonths(facts.seasons, value);
        const snowDays = months.map((month) => climate.monthSnowDays[month - 1]);
        const detail = months
          .map((month, place) => `month ${month}: ${snowDays[place].toFixed(1)} snow days`)
          .join(", ");
        const isNearLimit = snowDays.every((days) => Math.abs(days - 1) <= SNOW_DAY_MARGIN);
        const reason = STUDY.acceptedSeasonDifferences[name];
        if (!isWinterFlipOnly(facts.seasons, value, months)) {
          failures.push(`${difference} (${detail})`);
        } else if (isNearLimit) {
          notes.push(`${difference}, near the 1 day limit (${detail})`);
        } else if (reason !== undefined) {
          notes.push(`${difference}, accepted: ${reason} (${detail})`);
        } else {
          failures.push(`${difference} (${detail})`);
        }
      }
      const errors = climate.monthTemperatures.map((temperature, month) =>
        Math.abs(temperature - saved.temperatures[month]),
      );
      if (saved.isModel !== true && Math.max(...errors) > MAX_TEMPERATURE_ERROR) {
        failures.push(`${name}: temperature off by ${Math.max(...errors).toFixed(2)} °C`);
      }
    }
    const study = STUDY.studyTemperatures[name];
    if (study !== undefined) {
      const temperature = climate.monthTemperatures[study.month - 1];
      console.log(
        `  study: month ${study.month} ${study.temperature}, grid ${temperature.toFixed(1)}`,
      );
    }
    for (const month of STUDY.snowyMonths1Cm[name] ?? []) {
      if (climate.monthSnowDays[month - 1] < 1) {
        failures.push(`${name}: month ${month} has under 1 snow day, the study 1 or more`);
      }
    }
    if (STUDY.noSnow.includes(name) && facts.weather.includes("snow")) {
      failures.push(`${name}: snow weather, the study has no snow`);
    }
  }
  console.log();
  if (notes.length > 0) {
    console.log("Allowed differences:\n  " + notes.join("\n  "));
  }
  if (failures.length > 0) {
    console.log("The gate FAILS:\n  " + failures.join("\n  "));
    process.exitCode = 1;
    return;
  }
  console.log("The gate passes.");
}

main();
