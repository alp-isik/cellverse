// Takes screenshots of the app with the time and the random numbers frozen, so two runs of the
// same code give the same pixels. Use it to prove that a change did not change the look:
//   node tools/screenshots/take-screenshots.js before
//   (make the change)
//   node tools/screenshots/take-screenshots.js after
//   node tools/screenshots/compare-screenshots.js before after
// The screenshots go to tools/screenshots/out/<name>/. That folder is not in git.
// It needs Chrome and the packages (run npm install once). It starts the Vite dev server, and
// Playwright drives the installed Chrome (see ../test-browser.js). Set CHROME_PATH if Chrome is not
// in the usual place.

const fs = require("fs");
const path = require("path");
const { getCasesOfNewViews } = require("../painted-views.js");
const { startTestServer, startChrome, newTestContext } = require("../test-browser.js");

// The US cases need a time zone with no country, so the browser language (en-US) gives the style
// (see getVisitorStyle in ui/visitor-format.js). UTC+1 is the offset of Oslo on the default date, so
// the scene stays the same.
const US_STYLE_ZONE = "Etc/GMT-1";

const OUT_DIR = path.join(__dirname, "out");

// An hour in each time of day, for a day in the middle of each season in Oslo.
const SEASON_HOURS = {
  spring: { dawn: 6.5, day: 12, dusk: 20, night: 23 },
  summer: { dawn: 4.5, day: 12, dusk: 22, night: 1 },
  autumn: { dawn: 8.3, day: 12, dusk: 17.5, night: 23 },
  winter: { dawn: 9.5, day: 12, dusk: 15, night: 23 },
};

// The painted views (see src/painted/): every season at 4 hours, the weather, and what only some places have. They read
// the real land and climate files of Oslo, the usual place (see after-load.js), and draw the picture with the processor, so every PC gives
// the same pixels.
function getPaintedCases() {
  const cases = [];
  const add = (name, values) =>
    cases.push({
      name: `painted-${name}`,
      values: { weather: "clear", ...values },
    });
  // The lake park has all seasons. The other views are lit by the same code, so fewer cases show them.
  for (const [season, hours] of Object.entries(SEASON_HOURS)) {
    for (const [timeOfDay, hour] of Object.entries(hours)) {
      const land = season === "summer" ? { scene: "summerLake", land: "hills" } : {};
      add(`${season}-${timeOfDay}`, { view: "lake", season, hour, ...land });
    }
  }
  for (const view of ["fjord", "forest", "beach", "harbour", "valley"]) {
    for (const [timeOfDay, hour] of Object.entries(SEASON_HOURS.summer)) {
      add(`${view}-${timeOfDay}`, { view, season: "summer", hour });
    }
    add(`${view}-spring`, { view, season: "spring", hour: 12 });
    add(`${view}-autumn`, { view, season: "autumn", hour: 13, seconds: 300 });
    add(`${view}-winter`, { view, season: "winter", hour: 12 });
    add(`${view}-winter-night`, { view, season: "winter", hour: 23 });
    add(`${view}-rain`, { view, season: "autumn", hour: 12, weather: "rain" });
    add(`${view}-fog`, { view, season: "spring", hour: 9, weather: "fog" });
    add(`${view}-pixel`, { view, season: "summer", hour: 12, quality: "pixel" });
  }
  // A place with a wet and a dry season: green in August, dry in February. Narok is a small town, Nairobi has a skyline.
  const inKenya = { view: "savanna", climate: "wetdry" };
  const savanna = { ...inKenya, place: "KE/Narok", population: 40000 };
  const [wet, dry] = ["2026-08-20", "2026-02-10"];
  add("savanna-wet", { ...savanna, date: wet, hour: 13 });
  add("savanna-wet-dawn", { ...savanna, date: wet, hour: 6.2 });
  add("savanna-wet-night", { ...savanna, date: wet, hour: 1 });
  add("savanna-rain", { ...savanna, date: wet, hour: 12, weather: "rain" });
  add("savanna-fog", { ...savanna, date: wet, hour: 9, weather: "fog" });
  add("savanna-dry", { ...savanna, date: dry, hour: 11, seconds: 300 });
  add("savanna-dry-dusk", { ...savanna, date: dry, hour: 16.9, seconds: 60 });
  add("savanna-between", { ...savanna, date: "2026-10-20", hour: 12, seconds: 150 });
  add("savanna-pixel", { ...savanna, date: dry, hour: 13, quality: "pixel" });
  const nairobi = { skyline: "KE/Nairobi", at: "-1.28,36.82", zone: "Africa/Nairobi" };
  add("savanna-nairobi", { ...inKenya, ...nairobi, date: dry, hour: 15 });
  const rice = { view: "rice", climate: "wetdry" };
  add("rice-wet", { ...rice, date: wet, hour: 10 });
  add("rice-wet-dawn", { ...rice, date: wet, hour: 6.3 });
  add("rice-wet-dusk", { ...rice, date: wet, hour: 20.9 });
  add("rice-wet-night", { ...rice, date: wet, hour: 1 });
  add("rice-rain", { ...rice, date: wet, hour: 12, weather: "rain" });
  add("rice-fog", { ...rice, date: wet, hour: 9, weather: "fog" });
  add("rice-ripe", { ...rice, date: "2026-10-25", hour: 12 });
  add("rice-dry", { ...rice, date: dry, hour: 13, seconds: 200 });
  add("rice-pixel", { ...rice, date: wet, hour: 12, quality: "pixel" });
  // Olive land with a green winter and a dry summer. Sirince is a village, Izmir has a skyline.
  const olives = { view: "hills", climate: "drysummer" };
  const hills = { ...olives, place: "TR/Sirince", population: 600 };
  add("hills-spring", { ...hills, date: "2026-04-20", hour: 13 });
  add("hills-spring-dawn", { ...hills, date: "2026-04-25", hour: 6.1 });
  add("hills-summer", { ...hills, date: "2026-07-25", hour: 11 });
  add("hills-summer-dusk", { ...hills, date: "2026-08-10", hour: 20.3 });
  add("hills-night", { ...hills, date: "2026-05-20", hour: 0.5 });
  add("hills-harvest", { ...hills, date: "2026-11-10", hour: 11 });
  add("hills-winter-overcast", { ...hills, date: "2026-01-20", hour: 12, weather: "overcast" });
  add("hills-rain", { ...hills, date: "2026-12-10", hour: 13, weather: "rain" });
  add("hills-fog", { ...hills, date: "2026-02-10", hour: 9.5, weather: "fog" });
  add("hills-pixel", { ...hills, date: "2026-07-25", hour: 13, quality: "pixel" });
  const izmir = { skyline: "TR/Izmir", at: "38.42,27.14", zone: "Europe/Istanbul" };
  add("hills-izmir", { ...olives, ...izmir, date: "2026-06-10", hour: 18 });
  // Manaus has high water in May and sandbanks in October.
  const jungle = { view: "rainforest", climate: "amazon", place: "BR/Tefe", population: 59000 };
  const amazon = { ...jungle, at: "-3.1,-60.02", zone: "America/Manaus" };
  const congo = { ...jungle, at: "0.52,25.2", zone: "Africa/Lubumbashi" };
  const borneo = { ...jungle, at: "1.55,110.34", zone: "Asia/Kuching" };
  const [high, low] = ["2026-05-10", "2026-10-10"];
  add("rainforest-high", { ...amazon, date: high, hour: 10 });
  add("rainforest-dawn", { ...amazon, date: high, hour: 5.4 });
  add("rainforest-low", { ...amazon, date: low, hour: 15 });
  add("rainforest-low-dusk", { ...amazon, date: low, hour: 17.4 });
  add("rainforest-night", { ...amazon, date: high, hour: 23 });
  add("rainforest-rain", { ...amazon, date: high, hour: 13, weather: "rain" });
  add("rainforest-fog", { ...amazon, date: high, hour: 7, weather: "fog" });
  add("rainforest-overcast", { ...amazon, date: low, hour: 12, weather: "overcast" });
  add("rainforest-pixel", { ...amazon, date: low, hour: 12, quality: "pixel" });
  add("rainforest-congo", { ...congo, date: high, hour: 9, seconds: 60 });
  add("rainforest-congo-bats", { ...congo, date: high, hour: 18.6, seconds: 60 });
  add("rainforest-borneo", { ...borneo, date: high, hour: 16, seconds: 200 });
  // The desert looks nearly the same all year. Al Kharj is a small town, Cairo has a skyline.
  const dunes = { view: "desert", climate: "desert" };
  const oasis = { ...dunes, at: "24.1,47.3", zone: "Asia/Riyadh", place: "SA/Al Kharj" };
  const arizona = { ...dunes, at: "33.4,-112.6", zone: "America/Phoenix", place: "US/Buckeye" };
  add("desert-day", { ...oasis, date: "2026-10-10", hour: 13 });
  add("desert-dawn", { ...oasis, date: "2026-05-02", hour: 5.5 });
  add("desert-dusk", { ...oasis, date: "2026-05-02", hour: 17.6, seconds: 150 });
  add("desert-night", { ...oasis, date: "2026-05-01", hour: 23, seconds: 30 });
  add("desert-tea", { ...oasis, date: "2026-05-10", hour: 18.8, seconds: 60 });
  add("desert-dust", { ...oasis, date: "2026-04-10", hour: 14, wind: 39 });
  add("desert-overcast", { ...oasis, date: "2026-12-10", hour: 11, weather: "overcast" });
  add("desert-rain", { ...oasis, date: "2026-01-20", hour: 12, weather: "rain" });
  add("desert-fog", { ...oasis, date: "2026-01-10", hour: 9, weather: "fog" });
  add("desert-pixel", { ...oasis, date: "2026-10-10", hour: 13, quality: "pixel" });
  add("desert-arizona", { ...arizona, date: "2026-05-02", hour: 8, seconds: 110 });
  const cairo = { skyline: "EG/Cairo", at: "30.06,31.25", zone: "Africa/Cairo" };
  add("desert-cairo", { ...dunes, ...cairo, date: "2026-04-24", hour: 10 });
  // The steppe: green in May, gold in August, and snow.
  const anatolia = {
    view: "steppe",
    climate: "steppe",
    at: "38.66,32.92",
    zone: "Europe/Istanbul",
    place: "TR/Cihanbeyli",
  };
  const mongolia = {
    ...anatolia,
    climate: "coldsteppe",
    at: "47.9,105.2",
    zone: "Asia/Ulaanbaatar",
    place: "MN/Lun",
  };
  add("steppe-blossom", { ...anatolia, date: "2026-04-05", hour: 9 });
  add("steppe-spring", { ...anatolia, date: "2026-05-05", hour: 9, seconds: 150 });
  add("steppe-summer", { ...anatolia, date: "2026-07-05", hour: 16, seconds: 66 });
  add("steppe-autumn-dusk", { ...anatolia, date: "2026-10-30", hour: 16.6 });
  add("steppe-winter", { ...anatolia, date: "2026-01-20", hour: 12 });
  add("steppe-night", { ...anatolia, date: "2026-07-05", hour: 22, seconds: 52 });
  add("steppe-rain", { ...anatolia, date: "2026-04-25", hour: 14, weather: "rain" });
  add("steppe-fog", { ...anatolia, date: "2026-11-20", hour: 9, weather: "fog" });
  add("steppe-snow", { ...anatolia, date: "2026-01-20", hour: 11, weather: "snow", wind: 30 });
  add("steppe-pixel", { ...anatolia, date: "2026-07-05", hour: 13, quality: "pixel" });
  add("steppe-mongolia", { ...mongolia, date: "2026-07-12", hour: 18 });
  add("steppe-mongolia-winter", { ...mongolia, date: "2026-01-20", hour: 11 });
  // The high dry land, with the real climate of each place: green in February and bare in August in the Andes, green in
  // August and white in January in Tibet, and never green in Kashgar.
  const pass = { view: "highland", population: 5000 };
  const puna = { ...pass, at: "-16.5,-68.15", zone: "America/La_Paz", place: "BO/Achacachi" };
  const tibet = { ...pass, at: "31,91.1", zone: "Asia/Shanghai", place: "CN/Damxung" };
  const oasisTown = { ...pass, at: "39.47,75.99", zone: "Asia/Shanghai", place: "CN/Kashgar" };
  add("highland-green", { ...puna, date: "2026-02-10", hour: 10 });
  add("highland-dry", { ...puna, date: "2026-08-10", hour: 14 });
  add("highland-dusk", { ...puna, date: "2026-05-20", hour: 17.9 });
  add("highland-night", { ...puna, date: "2026-08-10", hour: 21 });
  add("highland-rain", { ...puna, date: "2026-01-20", hour: 13, weather: "rain" });
  add("highland-fog", { ...puna, date: "2026-02-20", hour: 8, weather: "fog" });
  add("highland-overcast", { ...puna, date: "2026-10-20", hour: 12, weather: "overcast" });
  add("highland-pixel", { ...puna, date: "2026-02-10", hour: 16, quality: "pixel" });
  add("highland-tibet", { ...tibet, date: "2026-08-10", hour: 17 });
  add("highland-tibet-dawn", { ...tibet, date: "2026-07-10", hour: 6.95 });
  add("highland-tibet-winter", { ...tibet, date: "2026-01-15", hour: 13 });
  add("highland-tibet-snow", { ...tibet, date: "2026-11-15", hour: 11, weather: "snow" });
  add("highland-kashgar", { ...oasisTown, date: "2026-05-10", hour: 15 });
  // The tundra near both poles, with the real climate, water and sun of each place.
  const coast = { view: "tundra", population: 5000 };
  const nuuk = { ...coast, at: "64.18,-51.72", zone: "America/Nuuk", place: "GL/Nuuk" };
  const svalbard = {
    ...coast,
    at: "78.22,15.64",
    zone: "Arctic/Longyearbyen",
    place: "NO/Longyearbyen",
  };
  const alaska = {
    ...coast,
    at: "71.29,-156.79",
    zone: "America/Anchorage",
    place: "US/Utqiagvik",
  };
  const casey = { ...coast, at: "-66.28,110.53", zone: "Antarctica/Casey", place: "AQ/Casey" };
  const norilsk = { ...coast, at: "69.35,88.2", zone: "Asia/Krasnoyarsk", place: "RU/Norilsk" };
  add("tundra-summer", { ...nuuk, date: "2026-07-10", hour: 13 });
  add("tundra-white-night", { ...nuuk, date: "2026-06-15", hour: 0.5 });
  add("tundra-autumn", { ...nuuk, date: "2026-09-05", hour: 16 });
  add("tundra-rain", { ...nuuk, date: "2026-08-20", hour: 14, weather: "rain" });
  add("tundra-fog", { ...nuuk, date: "2026-10-20", hour: 10, weather: "fog" });
  add("tundra-overcast", { ...nuuk, date: "2026-05-10", hour: 12, weather: "overcast" });
  add("tundra-pixel", { ...nuuk, date: "2026-07-10", hour: 15, quality: "pixel" });
  add("tundra-midnight-sun", { ...svalbard, date: "2026-06-20", hour: 0 });
  add("tundra-polar-night", { ...svalbard, date: "2026-12-01", hour: 20 });
  add("tundra-polar-noon", { ...svalbard, date: "2026-11-20", hour: 12 });
  add("tundra-floes", { ...svalbard, date: "2026-04-25", hour: 2 });
  add("tundra-sea-ice", { ...alaska, date: "2026-03-10", hour: 13, seconds: 600 });
  add("tundra-snow", { ...alaska, date: "2026-03-10", hour: 13, weather: "snow", wind: 35 });
  add("tundra-antarctica", { ...casey, date: "2026-01-10", hour: 11, seconds: 13 });
  add("tundra-southern-lights", { ...casey, date: "2026-07-20", hour: 22 });
  add("tundra-norilsk", { ...norilsk, date: "2026-08-20", hour: 15 });
  // London has 2 views: the river in the evening, at night, in rain and fog, and the hill on clear days and in snow.
  const london = { at: "51.509,-0.126", zone: "Europe/London", place: "GB/London" };
  const river = { ...london, population: 8900000, view: "thames" };
  const hilltop = { ...river, view: "primrose" };
  add("thames-noon", { ...river, date: "2026-07-08", hour: 13 });
  add("thames-dusk", { ...river, date: "2026-10-20", hour: 18 });
  add("thames-rush", { ...river, date: "2026-11-10", hour: 17.2, weather: "rain" });
  add("thames-night", { ...river, date: "2026-10-20", hour: 3 });
  add("thames-winter", { ...river, date: "2026-01-14", hour: 12, weather: "overcast" });
  add("thames-fog", { ...river, date: "2026-01-14", hour: 12, weather: "fog" });
  add("thames-snow", { ...river, date: "2026-01-14", hour: 15, weather: "snow" });
  add("thames-pixel", { ...river, date: "2026-10-20", hour: 18, quality: "pixel" });
  add("primrose-summer", { ...hilltop, date: "2026-07-08", hour: 13 });
  add("primrose-blossom", { ...hilltop, date: "2026-04-28", hour: 9 });
  add("primrose-autumn", { ...hilltop, date: "2026-10-24", hour: 10 });
  add("primrose-sunrise", { ...hilltop, date: "2026-12-22", hour: 8.35 });
  add("primrose-night", { ...hilltop, date: "2026-10-24", hour: 21 });
  add("primrose-mist", { ...hilltop, date: "2026-10-24", hour: 8.5, weather: "fog" });
  add("primrose-snow", { ...hilltop, date: "2026-01-14", hour: 12, weather: "snow" });
  add("primrose-pixel", { ...hilltop, date: "2026-07-08", hour: 13, quality: "pixel" });
  // Oslo from Ekeberg: the lights of the evening, the late night and the early morning, and the light night of June.
  const ekeberg = {
    ...{ view: "ekeberg", at: "59.913,10.746", zone: "Europe/Oslo", place: "NO/Oslo" },
    population: 580000,
  };
  add("ekeberg-summer", { ...ekeberg, date: "2026-07-08", hour: 13 });
  add("ekeberg-autumn", { ...ekeberg, date: "2026-10-12", hour: 14 });
  add("ekeberg-evening", { ...ekeberg, date: "2026-12-10", hour: 17 });
  add("ekeberg-night", { ...ekeberg, date: "2026-10-14", hour: 21 });
  add("ekeberg-late", { ...ekeberg, date: "2026-12-10", hour: 1, weather: "overcast" });
  add("ekeberg-june", { ...ekeberg, date: "2026-06-20", hour: 23 });
  add("ekeberg-rain", { ...ekeberg, date: "2026-10-14", hour: 19, weather: "rain" });
  add("ekeberg-fog", { ...ekeberg, date: "2026-10-10", hour: 10, weather: "fog" });
  add("ekeberg-snow", { ...ekeberg, date: "2026-01-20", hour: 12, weather: "snow" });
  // Sognsvann: the lake in summer and at dusk, the first ice, the swept ring for the skaters, and the lake in bad weather.
  const sognsvann = { ...ekeberg, view: "sognsvann" };
  add("sognsvann-summer", { ...sognsvann, date: "2026-07-08", hour: 13 });
  add("sognsvann-dusk", { ...sognsvann, date: "2026-07-08", hour: 21.8 });
  add("sognsvann-night", { ...sognsvann, date: "2026-10-24", hour: 23 });
  add("sognsvann-first-ice", { ...sognsvann, date: "2026-12-12", hour: 12 });
  add("sognsvann-winter", { ...sognsvann, date: "2026-01-20", hour: 12 });
  add("sognsvann-rain", { ...sognsvann, date: "2026-07-20", hour: 14, weather: "rain" });
  add("sognsvann-fog", { ...sognsvann, date: "2026-10-10", hour: 9, weather: "fog" });
  add("sognsvann-pixel", { ...sognsvann, date: "2026-07-08", hour: 13, quality: "pixel" });
  // Dyna: the flag by day, the light at dusk and at night, crests in a storm, and snow on the roof.
  const dyna = { ...ekeberg, view: "dyna" };
  add("dyna-summer", { ...dyna, date: "2026-07-08", hour: 13 });
  add("dyna-dusk", { ...dyna, date: "2026-07-08", hour: 22 });
  add("dyna-night", { ...dyna, date: "2026-12-10", hour: 18, seconds: 1.4 });
  add("dyna-dark", { ...dyna, date: "2026-12-10", hour: 18, seconds: 2.3 });
  add("dyna-storm", { ...dyna, date: "2026-10-12", hour: 15, weather: "storm" });
  add("dyna-fog", { ...dyna, date: "2026-10-10", hour: 9, weather: "fog" });
  add("dyna-winter", { ...dyna, date: "2026-01-20", hour: 12 });
  add("dyna-pixel", { ...dyna, date: "2026-07-08", hour: 13, quality: "pixel" });
  // The Akerselva: the falls in summer, high in the rain of May, with ice in January, and the lit windows of an evening.
  const akerselva = { ...ekeberg, view: "akerselva" };
  add("akerselva-summer", { ...akerselva, date: "2026-07-08", hour: 13 });
  add("akerselva-dusk", { ...akerselva, date: "2026-07-08", hour: 22 });
  add("akerselva-night", { ...akerselva, date: "2026-10-22", hour: 19.5 });
  add("akerselva-rain", { ...akerselva, date: "2026-05-02", hour: 14, weather: "rain" });
  add("akerselva-fog", { ...akerselva, date: "2026-10-10", hour: 9, weather: "fog" });
  add("akerselva-winter", { ...akerselva, date: "2026-01-20", hour: 12 });
  add("akerselva-pixel", { ...akerselva, date: "2026-07-08", hour: 13, quality: "pixel" });
  add("ekeberg-pixel", { ...ekeberg, date: "2026-10-14", hour: 21, quality: "pixel" });
  // Aker Brygge: the steps, the lit houses, the 3 clocks and the wet stones.
  const brygge = { ...ekeberg, view: "akerbrygge" };
  add("akerbrygge-summer", { ...brygge, date: "2026-07-08", hour: 13 });
  add("akerbrygge-dusk", { ...brygge, date: "2026-09-10", hour: 20 });
  add("akerbrygge-night", { ...brygge, date: "2026-10-14", hour: 22 });
  add("akerbrygge-rain", { ...brygge, date: "2026-10-14", hour: 19, weather: "rain" });
  add("akerbrygge-fog", { ...brygge, date: "2026-10-10", hour: 10, weather: "fog" });
  add("akerbrygge-snow", { ...brygge, date: "2026-01-20", hour: 12, weather: "snow" });
  add("akerbrygge-winter", { ...brygge, date: "2026-01-20", hour: 11 });
  add("akerbrygge-pixel", { ...brygge, date: "2026-10-14", hour: 22, quality: "pixel" });
  // Bjørvika: the light of the Opera at every hour and in every weather.
  const opera = { ...ekeberg, view: "bjorvika" };
  add("bjorvika-summer", { ...opera, date: "2026-07-08", hour: 13 });
  add("bjorvika-dusk", { ...opera, date: "2026-10-14", hour: 18.7 });
  add("bjorvika-night", { ...opera, date: "2026-10-14", hour: 22 });
  add("bjorvika-late", { ...opera, date: "2026-12-10", hour: 2 });
  add("bjorvika-rain", { ...opera, date: "2026-10-14", hour: 19, weather: "rain" });
  add("bjorvika-fog", { ...opera, date: "2026-10-10", hour: 10, weather: "fog" });
  add("bjorvika-snow", { ...opera, date: "2026-01-20", hour: 12, weather: "snow" });
  add("bjorvika-winter", { ...opera, date: "2026-01-20", hour: 11 });
  add("bjorvika-pixel", { ...opera, date: "2026-10-14", hour: 22, quality: "pixel" });
  // Karl Johans gate: the lit shops, the clock of the hotel, the wet setts and the bare limes.
  const street = { ...ekeberg, view: "karljohan" };
  add("karljohan-summer", { ...street, date: "2026-07-08", hour: 13 });
  add("karljohan-autumn", { ...street, date: "2026-10-14", hour: 14 });
  add("karljohan-dusk", { ...street, date: "2026-09-10", hour: 20 });
  add("karljohan-night", { ...street, date: "2026-10-14", hour: 22 });
  add("karljohan-rain", { ...street, date: "2026-10-14", hour: 19, weather: "rain" });
  add("karljohan-fog", { ...street, date: "2026-10-10", hour: 10, weather: "fog" });
  add("karljohan-snow", { ...street, date: "2026-01-20", hour: 12, weather: "snow" });
  add("karljohan-advent", { ...street, date: "2026-12-22", hour: 17, weather: "overcast" });
  add("karljohan-pixel", { ...street, date: "2026-10-14", hour: 22, quality: "pixel" });
  // Holmenkollen: the ski jump in white light, the snow on the wood, and the lights of the city below.
  const jump = { ...ekeberg, view: "holmenkollen" };
  add("holmenkollen-summer", { ...jump, date: "2026-07-08", hour: 13 });
  add("holmenkollen-autumn", { ...jump, date: "2026-10-08", hour: 14 });
  add("holmenkollen-dusk", { ...jump, date: "2026-10-20", hour: 17.7, weather: "cloudy" });
  add("holmenkollen-night", { ...jump, date: "2026-10-10", hour: 21 });
  add("holmenkollen-fog", { ...jump, date: "2026-10-20", hour: 11, weather: "fog" });
  add("holmenkollen-snow", { ...jump, date: "2026-01-20", hour: 12, weather: "snow" });
  add("holmenkollen-snow-night", { ...jump, date: "2026-01-20", hour: 20, weather: "snow" });
  add("holmenkollen-winter", { ...jump, date: "2026-02-10", hour: 13 });
  add("holmenkollen-pixel", { ...jump, date: "2026-10-10", hour: 21, quality: "pixel" });
  // Damstredet: the garden, the bare trees, the smoke, and the lamps on the wet cobbles.
  const lane = { ...ekeberg, view: "damstredet" };
  add("damstredet-summer", { ...lane, date: "2026-06-20", hour: 12 });
  add("damstredet-autumn", { ...lane, date: "2026-10-12", hour: 14 });
  add("damstredet-dusk", { ...lane, date: "2026-06-20", hour: 21.8, weather: "cloudy" });
  add("damstredet-night", { ...lane, date: "2026-10-12", hour: 22 });
  add("damstredet-rain", { ...lane, date: "2026-10-12", hour: 19, weather: "rain" });
  add("damstredet-fog", { ...lane, date: "2026-10-20", hour: 10, weather: "fog" });
  add("damstredet-snow", { ...lane, date: "2026-01-20", hour: 12, weather: "snow" });
  add("damstredet-advent", { ...lane, date: "2026-12-15", hour: 18 });
  add("damstredet-pixel", { ...lane, date: "2026-10-12", hour: 19, quality: "pixel" });
  // Zojo-ji in Tokyo: the tower in its light, the blossom, and snow on the roofs.
  const temple = {
    ...{ view: "zojoji", at: "35.69,139.69", zone: "Asia/Tokyo", place: "JP/Tokyo" },
    population: 9733276,
  };
  add("zojoji-summer", { ...temple, date: "2026-07-08", hour: 12 });
  add("zojoji-blossom", { ...temple, date: "2026-04-03", hour: 11 });
  add("zojoji-dusk", { ...temple, date: "2026-01-15", hour: 17.3 });
  add("zojoji-night", { ...temple, date: "2026-08-08", hour: 21 });
  add("zojoji-rain", { ...temple, date: "2026-06-20", hour: 21, weather: "rain" });
  add("zojoji-fog", { ...temple, date: "2026-11-10", hour: 9, weather: "fog" });
  add("zojoji-snow", { ...temple, date: "2026-01-22", hour: 13, weather: "snow" });
  // The Golden Horn in Istanbul: the hill of the old city, and the tower whose light tells the weather.
  const horn = {
    ...{ view: "goldenhorn", at: "41.01,28.95", zone: "Europe/Istanbul", place: "TR/Istanbul" },
    population: 15701602,
  };
  add("goldenhorn-summer", { ...horn, date: "2026-07-10", hour: 12 });
  add("goldenhorn-sunset", { ...horn, date: "2026-12-20", hour: 17.1 });
  add("goldenhorn-dusk", { ...horn, date: "2026-01-15", hour: 18.3 });
  add("goldenhorn-night", { ...horn, date: "2026-01-15", hour: 20 });
  add("goldenhorn-rain", { ...horn, date: "2026-03-20", hour: 21, weather: "rain" });
  add("goldenhorn-fog", { ...horn, date: "2026-01-10", hour: 9.5, weather: "fog" });
  add("goldenhorn-snow", { ...horn, date: "2026-01-22", hour: 14, weather: "snow" });
  // The Avenue de Camoëns in Paris: the tower behind the trees, the 2 lamps, and what shows when the leaves are gone.
  const avenue = {
    ...{ view: "camoens", at: "48.85,2.35", zone: "Europe/Paris", place: "FR/Paris" },
    population: 2138551,
  };
  add("camoens-summer", { ...avenue, date: "2026-07-10", hour: 12 });
  add("camoens-sunrise", { ...avenue, date: "2026-04-05", hour: 9 });
  add("camoens-autumn", { ...avenue, date: "2026-10-28", hour: 12 });
  add("camoens-dusk", { ...avenue, date: "2026-10-10", hour: 19.7 });
  add("camoens-night", { ...avenue, date: "2026-01-15", hour: 20 });
  add("camoens-rain", { ...avenue, date: "2026-11-20", hour: 21, weather: "rain" });
  add("camoens-fog", { ...avenue, date: "2026-01-10", hour: 10, weather: "fog" });
  add("camoens-snow", { ...avenue, date: "2026-01-22", hour: 14, weather: "snow" });
  // The Pond in Central Park, New York: the towers over the trees, their windows, the low winter sun and the bare trees.
  const pond = {
    ...{ view: "centralpark", at: "40.71,-74.01", zone: "America/New_York", place: "US/New York" },
    population: 8804190,
  };
  add("centralpark-summer", { ...pond, date: "2026-07-10", hour: 13 });
  add("centralpark-autumn", { ...pond, date: "2026-10-22", hour: 11 });
  add("centralpark-winter-sun", { ...pond, date: "2026-12-20", hour: 12 });
  add("centralpark-dusk", { ...pond, date: "2026-12-15", hour: 17 });
  add("centralpark-night", { ...pond, date: "2026-07-15", hour: 22 });
  add("centralpark-rain", { ...pond, date: "2026-10-20", hour: 20.5, weather: "rain" });
  add("centralpark-fog", { ...pond, date: "2026-01-10", hour: 10, weather: "fog" });
  add("centralpark-snow", { ...pond, date: "2026-01-22", hour: 14, weather: "snow" });
  // The Harbour Bridge in Sydney: the sun behind the arch, its lights, the harbour in rain, and the fireworks of New Year.
  const bridge = {
    ...{ view: "bluespoint", at: "-33.87,151.21", zone: "Australia/Sydney", place: "AU/Sydney" },
    population: 5557233,
  };
  add("bluespoint-summer", { ...bridge, date: "2026-01-10", hour: 13 });
  add("bluespoint-winter", { ...bridge, date: "2026-07-10", hour: 13 });
  add("bluespoint-sunrise", { ...bridge, date: "2026-12-20", hour: 6 });
  add("bluespoint-dusk", { ...bridge, date: "2026-03-20", hour: 19.2 });
  add("bluespoint-night", { ...bridge, date: "2026-03-20", hour: 21 });
  add("bluespoint-new-year", { ...bridge, date: "2026-01-01", hour: 0.05 });
  add("bluespoint-rain", { ...bridge, date: "2026-06-10", hour: 14, weather: "rain" });
  add("bluespoint-fog", { ...bridge, date: "2026-06-20", hour: 9, weather: "fog" });
  add("beach-palms", {
    view: "beach",
    season: "summer",
    hour: 13,
    climate: "tropical",
    seconds: 37,
  });
  for (const weather of ["cloudy", "overcast", "fog", "rain", "snow", "storm", "hail"]) {
    add(`weather-${weather}`, { view: "lake", season: "autumn", hour: 12, weather, seconds: 7.1 });
  }
  add("frozen-lake", { view: "lake", season: "winter", hour: 12, land: "hills" });
  add("mild-winter", { view: "lake", season: "winter", hour: 12, climate: "wet" });
  add("quality-pixel", { view: "lake", season: "autumn", hour: 12, quality: "pixel" });
  const tokyo = { skyline: "JP/Tokyo", at: "35.69,139.69", zone: "Asia/Tokyo" };
  add("skyline-tokyo", { ...tokyo, view: "lake", season: "autumn", hour: 23 });
  // The sky over a place with no painting: by day, at sunset, a dark night with its stars, rain, and northern lights.
  const town = { view: "sky", skyline: "", season: "summer" };
  add("sky-day", { ...town, hour: 13 });
  add("sky-sunset", { ...town, hour: 21.6 });
  add("sky-night", { view: "sky", hour: 1, date: "2026-08-12", land: "flat" });
  add("sky-rain", { ...town, hour: 14, weather: "rain" });
  add("sky-aurora", { view: "sky", season: "winter", hour: 23 });
  // The painted skyline of a city under its real sky: over water by day, in rain, and with its lit tower at night.
  const autumn = { view: "sky", date: "2026-10-15" };
  const hudson = { skyline: "US/New York", at: "40.71,-74.01", zone: "America/New_York" };
  const seine = { skyline: "FR/Paris", at: "48.85,2.35", zone: "Europe/Paris" };
  add("sky-new-york", { ...autumn, ...hudson, hour: 12.5 });
  add("sky-new-york-rain", { ...autumn, ...hudson, hour: 14, weather: "rain" });
  add("sky-paris-night", { ...autumn, ...seine, hour: 21.5 });
  // The painted globe: day, night, winter with the lights of the poles, and on a phone.
  add("globe-day", { globe: "", hour: 12 });
  add("globe-night", { globe: "", hour: 0.5 });
  add("globe-winter", { globe: "", hour: 9, date: "2027-01-10" });
  add("globe-fade", { view: "lake", season: "winter", hour: 12, transition: 1.33 });
  cases.push({
    name: "painted-phone-upright",
    size: "390,844",
    values: {
      view: "lake",
      season: "autumn",
      hour: 12,
      weather: "clear",
    },
  });
  return [...cases, ...getCasesOfNewViews(cases)];
}

// The page around the picture: the menu, the title, the icons and the globe, on a desktop, a phone and a tablet.
function getPageCases() {
  const us = { locale: "en-US", timezoneId: US_STYLE_ZONE };
  // view: at this hour the rule of the city can pick 2 scenes.
  const usSnow = {
    view: "karljohan",
    season: "winter",
    hour: 15.75,
    weather: "snow",
    temperature: -3,
  };
  // The longest times stand on the line of the day here, like "12:57 AM".
  const longTimes = { climate: "tropical", season: "summer", scene: "rainforest", hour: 0.95 };
  const withMenu = { menu: "on", keys: "h" };
  const tropics = { climate: "tropical", hour: 12, ...withMenu };
  const phone = { size: "512,1108" };
  const phoneOnItsSide = { size: "844,390" };
  return [
    { name: "climate-mild-menu", values: { climate: "mild", hour: 12, menu: "on", keys: "2,h" } },
    // Snow never falls in the tropics, so the sky stays clear.
    { name: "climate-tropical-menu", values: { ...tropics, weather: "snow" } },
    { name: "climate-tropical-menu-harbour", values: { ...tropics, scene: "harbour" } },
    { name: "menu-winter", values: { season: "winter", hour: 12, ...withMenu } },
    {
      name: "menu-keys-autumn",
      values: { hour: 12, menu: "on", keys: "3,ArrowRight,ArrowRight,h" },
    },
    { name: "menu-keys-pause-tour", values: { hour: 9, menu: "on", keys: "2,ArrowLeft, ,t,h" } },
    { name: "menu-closed", values: { hour: 12, menu: "on" } },
    { name: "menu-more", values: { hour: 12, ...withMenu, click: "menu-more" } },
    { name: "menu-credits", values: { hour: 12, ...withMenu, click: "menu-more,about-button" } },
    { name: "menu-us-rainforest", ...us, size: "1280,720", values: { ...longTimes, ...withMenu } },
    {
      name: "phone-menu-us-rainforest",
      ...us,
      size: "390,844",
      values: { ...longTimes, ...withMenu },
    },
    { name: "menu-globe", values: { globe: "", hour: 12, ...withMenu } },
    { name: "phone-upright", ...phone, values: { season: "autumn", hour: 12 } },
    {
      name: "tablet-upright",
      size: "820,1180",
      values: { season: "winter", hour: 12, ...withMenu },
    },
    {
      name: "phone-sideways",
      ...phoneOnItsSide,
      values: { season: "spring", hour: 12, ...withMenu },
    },
    {
      name: "weather-line",
      values: { season: "winter", hour: 12, weather: "snow", temperature: -3 },
    },
    { name: "weather-line-us", ...us, values: usSnow },
    { name: "phone-upright-us", ...us, size: "390,844", values: usSnow },
    // Every weather icon, and the icon of the tab in each season, by day and by night.
    { name: "weather-icons", values: { icons: "" } },
    { name: "favicon-sheet", values: { favicon: "" } },
    // At the equinox the line between day and night goes from pole to pole.
    { name: "globe-equinox-dusk", values: { globe: "", hour: 18, date: "2027-03-20" } },
    { name: "globe-phone-upright", ...phone, values: { globe: "", hour: 12 } },
    {
      name: "globe-phone-sideways-menu",
      ...phoneOnItsSide,
      values: { globe: "", hour: 12, ...withMenu },
    },
    // The way from the globe into the place (see ?transition= in after-load.js).
    { name: "globe-sink-start", values: { season: "winter", hour: 12, transition: 1.5 } },
    { name: "globe-sink-night", values: { season: "autumn", hour: 23, transition: 1.9 } },
    // Without a graphics card every place shows the sky, and the globe is coarse.
    { name: "no-card-day", values: { webgl: "", season: "summer", hour: 13 } },
    { name: "no-card-night", values: { webgl: "", season: "winter", hour: 23 } },
    { name: "no-card-globe", values: { webgl: "", globe: "", hour: 12 } },
  ];
}

// How many old runs stay in OUT_DIR when a new run starts. A run takes about 700 MB.
const RUNS_TO_KEEP = 3;

// Returns the time of the newest file in a run folder. The folder's own time does not change
// when a run with the same name writes over its files, so the files tell when it last ran.
function getRunTime(runDir) {
  let newestTime = 0;
  for (const fileName of fs.readdirSync(runDir)) {
    const fileTime = fs.statSync(path.join(runDir, fileName)).mtimeMs;
    if (fileTime > newestTime) {
      newestTime = fileTime;
    }
  }
  return newestTime;
}

// Deletes the oldest runs, so only the newest RUNS_TO_KEEP stay, plus the new run.
// A run is a folder of screenshots.
function deleteOldRuns(newRunName) {
  if (!fs.existsSync(OUT_DIR)) {
    return;
  }
  const oldRuns = [];
  for (const entry of fs.readdirSync(OUT_DIR, { withFileTypes: true })) {
    const isOldRun = entry.isDirectory() && entry.name !== newRunName;
    if (isOldRun) {
      oldRuns.push({ name: entry.name, time: getRunTime(path.join(OUT_DIR, entry.name)) });
    }
  }
  // Newest first, so the runs after the first RUNS_TO_KEEP are the old ones.
  oldRuns.sort((a, b) => b.time - a.time);
  for (const run of oldRuns.slice(RUNS_TO_KEEP)) {
    fs.rmSync(path.join(OUT_DIR, run.name), { recursive: true, force: true });
    console.log("Deleted old run: " + run.name);
  }
}

// The screen size of a case, like a phone: "390,844". The others are 1920 x 1080, a full HD
// screen: 6 screen pixels for each grid step, so every fine pixel shows.
function getScreenSize(testCase) {
  let size = "1920,1080";
  if (testCase.size !== undefined) {
    size = testCase.size;
  }
  const [width, height] = size.split(",").map(Number);
  return { width, height };
}

// Takes one screenshot. Returns the script errors on that page: an empty list when there are none.
// Each case gets a new page with its own storage, so nothing is left from the case before.
// freeze.js runs before any script of the page.
async function takeScreenshot(browser, testPageUrl, testCase, screenshotDir) {
  // The menu shows only in the cases that ask for it (menu: "on"). webgl: the processor draws the paintings, so every PC gives
  // the same pixels.
  // art: only the finished picture counts, not the small art before it.
  const values = { menu: "off", webgl: "software", art: "fine", ...testCase.values };
  const pageUrl = testPageUrl + "?" + new URLSearchParams(values).toString();
  const context = await newTestContext(browser, {
    viewport: getScreenSize(testCase),
    locale: testCase.locale,
    timezoneId: testCase.timezoneId,
  });
  await context.addInitScript({ path: path.join(__dirname, "freeze.js") });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto(pageUrl);
  // after-load.js sets screenshotReady when its work is done, for example after the key presses.
  // Then the fonts must be loaded, and 2 more screen frames drawn, so the picture is complete.
  await page
    .waitForFunction(() => window.screenshotReady === true, null, { timeout: 30000 })
    .catch(() => {
      errors.push("The page did not get ready in 30 seconds.");
    });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    // The color of the title and the name of the scene fade in: they are at their end in the picture.
    document.getAnimations().forEach((animation) => animation.finish());
  });
  await page.screenshot({ path: path.join(screenshotDir, testCase.name + ".png") });
  await context.close();
  return errors;
}

function getAllCases() {
  return [...getPageCases(), ...getPaintedCases()];
}

// The cases to take. filterText picks some of them: the cases whose name holds one of its parts, like
// "painted-fjord,globe". Without it, all cases.
function getChosenCases(filterText) {
  if (filterText === undefined) {
    return getAllCases();
  }
  const parts = filterText.split(",");
  return getAllCases().filter((testCase) => parts.some((part) => testCase.name.includes(part)));
}

async function main() {
  const runName = process.argv[2];
  if (runName === undefined) {
    console.log(
      "Give the run a name, for example: node tools/screenshots/take-screenshots.js before",
    );
    process.exit(1);
  }
  // The run folder is deleted first, so a name like "../src" must not reach a folder outside out/.
  if (!/^[a-z0-9-]+$/i.test(runName)) {
    console.log("Use only letters, digits and - in the run name, for example: before");
    process.exit(1);
  }
  const chosenCases = getChosenCases(process.argv[3]);
  if (chosenCases.length === 0) {
    console.log("No case name holds " + process.argv[3] + ".");
    process.exit(1);
  }

  // A new run starts empty, so no old screenshot is left from a run with other cases.
  const screenshotDir = path.join(OUT_DIR, runName);
  deleteOldRuns(runName);
  fs.rmSync(screenshotDir, { recursive: true, force: true });
  fs.mkdirSync(screenshotDir, { recursive: true });

  const server = await startTestServer(path.join(__dirname, "after-load.js"));
  const browser = await startChrome();
  let errorCount = 0;
  for (const testCase of chosenCases) {
    const errors = await takeScreenshot(browser, server.url, testCase, screenshotDir);
    if (errors.length === 0) {
      console.log("ok     " + testCase.name);
    } else {
      console.log("ERROR  " + testCase.name + ": " + errors.join(" | "));
      errorCount++;
    }
  }
  await browser.close();
  await server.close();
  console.log(`Screenshots in ${screenshotDir}. Script errors: ${errorCount}.`);
  if (errorCount > 0) {
    process.exit(1);
  }
}

main();
