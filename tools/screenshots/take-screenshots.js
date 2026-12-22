// Takes screenshots of the clock with the time and the random numbers frozen, so two runs of the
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

// The camera position in the middle of each join (see camera.js).
const JOIN_POSITIONS = {
  "summer-autumn": 0.5,
  "autumn-winter": 1.5,
  "winter-spring": 2.5,
  "spring-summer": 3.5,
};

// The painted views (see src/painted/): every season at 4 hours, the weather, and what only some places have. They read
// the real land and climate files of Oslo, the usual place (see after-load.js), and draw the picture with the processor, so every PC gives
// the same pixels.
function getPaintedCases() {
  const cases = [];
  const add = (name, values) =>
    cases.push({
      name: `painted-${name}`,
      values: { painted: "on", webgl: "software", weather: "clear", ...values },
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
  add("savanna-nairobi", { ...inKenya, date: dry, hour: 15, skyline: "KE/Nairobi" });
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
  add("hills-izmir", { ...olives, date: "2026-06-10", hour: 18, skyline: "TR/Izmir" });
  // Manaus has high water in May and sandbanks in October. Each land has its own animals.
  const forest = { view: "rainforest", climate: "amazon" };
  const jungle = { ...forest, place: "BR/Tefe", population: 59000 };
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
  add("rainforest-manaus", { ...forest, date: high, hour: 20, skyline: "BR/Manaus" });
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
  add("desert-cairo", { ...dunes, date: "2026-04-24", hour: 10, skyline: "EG/Cairo" });
  // The steppe: green in May, gold in August, and snow. Cihanbeyli is a small town, Ankara has a skyline.
  const plain = { view: "steppe", climate: "steppe" };
  const anatolia = { ...plain, at: "38.66,32.92", zone: "Europe/Istanbul", place: "TR/Cihanbeyli" };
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
  add("steppe-ankara", { ...plain, date: "2026-06-10", hour: 12, skyline: "TR/Ankara" });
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
  add("highland-la-paz", { ...puna, date: "2026-06-10", hour: 20, skyline: "BO/La Paz" });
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
  const norilsk = { view: "tundra", at: "69.35,88.2", zone: "Asia/Krasnoyarsk" };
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
  add("tundra-norilsk", { ...norilsk, date: "2026-08-20", hour: 15, skyline: "RU/Norilsk" });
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
  add("mode-ascii", { view: "lake", season: "autumn", hour: 12, mode: "ascii", cell: 2 });
  add("skyline-tokyo", { view: "lake", season: "autumn", hour: 23, skyline: "JP/Tokyo" });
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
  add("people", { view: "lake", season: "autumn", hour: 13, seconds: 700 });
  cases.push({
    name: "painted-phone-upright",
    size: "390,844",
    values: {
      painted: "on",
      webgl: "software",
      view: "lake",
      season: "autumn",
      hour: 12,
      weather: "clear",
    },
  });
  return cases;
}

// Returns the list of screenshots to take: a name, and the test values for the address.
function getCases() {
  const cases = [];
  for (const [season, hours] of Object.entries(SEASON_HOURS)) {
    for (const [timeOfDay, hour] of Object.entries(hours)) {
      cases.push({ name: `${season}-${timeOfDay}`, values: { season: season, hour: hour } });
    }
  }
  // The same day without the dark plants in the corners (see foreground-frame.js), to compare.
  cases.push({
    name: "frame-off-autumn-day",
    values: { season: "autumn", hour: 12, frame: "off" },
  });
  for (const [join, position] of Object.entries(JOIN_POSITIONS)) {
    cases.push({ name: `join-${join}-day`, values: { tour: "paused", cam: position, hour: 12 } });
    cases.push({ name: `join-${join}-night`, values: { tour: "paused", cam: position, hour: 23 } });
  }
  // A mild place has no snowy winter, so its world is summer, autumn and spring (see climate.js).
  // Then autumn is at 1, and the join from autumn to spring at 1.5. A tropical place is summer only, so
  // the camera stays on summer, also when it is told to go to a join.
  cases.push({
    name: "climate-mild-join-autumn-spring-day",
    values: { climate: "mild", tour: "paused", cam: 1.5, hour: 12 },
  });
  cases.push({
    name: "climate-mild-join-autumn-spring-night",
    values: { climate: "mild", tour: "paused", cam: 1.5, hour: 23 },
  });
  // The trees on the beach follow the climate (see getBeachTreesWith in climate-rules.js): leafy trees where
  // the winter is mild, palms where it is warm all year. Without a climate, a birch.
  cases.push({ name: "beach-trees-mild", values: { climate: "mild", season: "summer", hour: 12 } });
  // ?climate=wet has the month means and the rain of Istanbul: a stone pine on the beach.
  cases.push({
    name: "beach-trees-stone-pine",
    values: { climate: "wet", season: "summer", hour: 12 },
  });
  cases.push({
    name: "beach-trees-tropical",
    values: { climate: "tropical", tour: "paused", cam: 0, hour: 12 },
  });
  // The menu of a mild place has no Winter button, and Summer moves the date to its middle month.
  cases.push({
    name: "climate-mild-menu",
    values: { climate: "mild", hour: 12, menu: "on", keys: "2,h" },
  });
  // A place with a mild winter, like Istanbul, has all 4 seasons, and the mild winter park in place of
  // the frozen lake (see mild-winter.js). Its hot, dry summer adds the dry hills after the beach (see
  // dry-hills.js), so winter is at 3, between the joins at 2.5 and 3.5.
  cases.push({
    name: "climate-wet-winter-day",
    values: { climate: "wet", season: "winter", hour: 12 },
  });
  // Frost on the grass: full at night, half melted in the morning, gone at noon (see frost.js).
  cases.push({
    name: "climate-wet-winter-morning",
    values: { climate: "wet", season: "winter", hour: 9.5 },
  });
  cases.push({
    name: "climate-wet-winter-dusk",
    values: { climate: "wet", season: "winter", hour: 16 },
  });
  cases.push({
    name: "climate-wet-winter-night",
    values: { climate: "wet", season: "winter", hour: 23 },
  });
  cases.push({
    name: "climate-wet-winter-rain",
    values: { climate: "wet", season: "winter", hour: 12, weather: "rain" },
  });
  cases.push({
    name: "climate-wet-winter-snow",
    values: { climate: "wet", season: "winter", hour: 12, weather: "snow" },
  });
  cases.push({
    name: "climate-wet-winter-storm",
    values: { climate: "wet", season: "winter", hour: 12, weather: "storm" },
  });
  cases.push({
    name: "climate-wet-winter-skyline",
    values: { climate: "wet", season: "winter", hour: 12, skyline: "" },
  });
  cases.push({
    name: "climate-wet-join-autumn-winter",
    values: { climate: "wet", tour: "paused", cam: 2.5, hour: 12 },
  });
  cases.push({
    name: "climate-wet-join-winter-spring",
    values: { climate: "wet", tour: "paused", cam: 3.5, hour: 12 },
  });
  // A place with summer all year has 4 summer scenes: the beach (0), the bay (1), the harbour (2) and
  // the rainforest (3).
  cases.push({
    name: "climate-tropical-join-beach-bay",
    values: { climate: "tropical", tour: "paused", cam: 0.5, hour: 12 },
  });
  cases.push({
    name: "climate-tropical-bay-day",
    values: { climate: "tropical", tour: "paused", cam: 1, hour: 12 },
  });
  cases.push({
    name: "climate-tropical-bay-night",
    values: { climate: "tropical", tour: "paused", cam: 1, hour: 23 },
  });
  cases.push({
    name: "climate-tropical-bay-skyline",
    values: { climate: "tropical", tour: "paused", cam: 1, hour: 12, skyline: "" },
  });
  cases.push({
    name: "climate-tropical-join-bay-harbour",
    values: { climate: "tropical", tour: "paused", cam: 1.5, hour: 12, skyline: "" },
  });
  cases.push({
    name: "climate-tropical-harbour-day",
    values: { climate: "tropical", tour: "paused", cam: 2, hour: 12, skyline: "" },
  });
  cases.push({
    name: "climate-tropical-harbour-night",
    values: { climate: "tropical", tour: "paused", cam: 2, hour: 23, skyline: "" },
  });
  cases.push({
    name: "climate-tropical-join-harbour-rainforest",
    values: { climate: "tropical", tour: "paused", cam: 2.5, hour: 12, skyline: "" },
  });
  cases.push({
    name: "climate-tropical-rainforest-day",
    values: { climate: "tropical", tour: "paused", cam: 3, hour: 12, skyline: "" },
  });
  cases.push({
    name: "climate-tropical-rainforest-night",
    values: { climate: "tropical", tour: "paused", cam: 3, hour: 23, skyline: "" },
  });
  cases.push({
    name: "climate-tropical-join-rainforest-beach",
    values: { climate: "tropical", tour: "paused", cam: 3.5, hour: 12, skyline: "" },
  });
  // A hot desert place, like Cairo, has the desert in every season (see desert.js): dunes, mesas, an
  // oasis with no water near, and a far shore of sand by the sea, a lake or a river. Siwa is a small
  // oasis town, so no skyline stands on the dunes.
  const siwa = { climate: "desert", place: "EG/Siwa", population: 5000, scene: "desert" };
  for (const [time, hour] of Object.entries(SEASON_HOURS.summer)) {
    cases.push({
      name: `desert-${time}`,
      values: { ...siwa, land: "flat", season: "summer", hour: hour },
    });
  }
  for (const land of ["steep", "hills", "river"]) {
    cases.push({
      name: `desert-water-${land}`,
      values: { ...siwa, land: land, season: "summer", hour: 12 },
    });
  }
  cases.push({
    name: "desert-join",
    values: { ...siwa, land: "flat", tour: "paused", cam: 0.5, hour: 12 },
  });
  cases.push({
    name: "desert-skyline",
    values: { climate: "desert", land: "flat", season: "summer", hour: 12, skyline: "EG/Cairo" },
  });
  // A place with dry, hot summers, like Rome (Köppen Cs), has the dry hills with olive trees in
  // summer (see dry-hills.js). Inland (hills) they take the place of the summer lake, at 0. By the
  // sea (no land known, so the beach), they come after the beach, at 1. Montalcino is a small town, so
  // no skyline stands on the far shore.
  const montalcino = { climate: "wet", place: "IT/Montalcino", population: 5000 };
  const dryHills = { ...montalcino, scene: "dryHills" };
  for (const [time, hour] of Object.entries(SEASON_HOURS.summer)) {
    cases.push({
      name: `dry-hills-${time}`,
      values: { ...dryHills, land: "hills", season: "summer", hour: hour },
    });
  }
  cases.push({
    name: "dry-hills-join-spring-dry-hills",
    values: { ...montalcino, land: "hills", tour: "paused", cam: 3.5, hour: 12 },
  });
  cases.push({
    name: "dry-hills-join-dry-hills-autumn",
    values: { ...montalcino, land: "hills", tour: "paused", cam: 0.5, hour: 12 },
  });
  cases.push({
    name: "dry-hills-join-beach-dry-hills",
    values: { ...montalcino, tour: "paused", cam: 0.5, hour: 12 },
  });
  // A tropical place has no Snow button, and a snow test weather there shows the real weather.
  cases.push({
    name: "climate-tropical-menu",
    values: { climate: "tropical", hour: 12, menu: "on", keys: "h", weather: "snow" },
  });
  // The menu with ?scene=bay: the camera rests on the bay, and the second dot under Summer is filled.
  cases.push({
    name: "climate-tropical-menu-bay",
    values: { climate: "tropical", hour: 12, menu: "on", keys: "h", scene: "bay" },
  });
  // The menu, also after key presses: a season, 1 hour on, pause, and the tour.
  cases.push({
    name: "menu-winter",
    values: { season: "winter", hour: 12, menu: "on", keys: "h" },
  });
  cases.push({
    name: "menu-keys-autumn",
    values: { hour: 12, menu: "on", keys: "3,ArrowRight,ArrowRight,h" },
  });
  cases.push({
    name: "menu-keys-pause-tour",
    values: { hour: 9, menu: "on", keys: "2,ArrowLeft, ,t,h" },
  });
  cases.push({ name: "menu-closed", values: { hour: 12, menu: "on" } });
  // The settings tab with About shows who made the clock and the data sources.
  cases.push({ name: "menu-credits", values: { hour: 12, menu: "on", keys: "i" } });
  // A US visitor in the rainforest at night: the longest status line, "12:57 AM" and the scene name.
  // The date and time, and the season and time of day, take 2 lines on a narrow menu.
  const usRainforest = {
    climate: "tropical",
    season: "summer",
    scene: "rainforest",
    hour: 0.95,
    menu: "on",
  };
  cases.push({
    name: "menu-us-rainforest",
    locale: "en-US",
    timezoneId: US_STYLE_ZONE,
    size: "1280,720",
    values: usRainforest,
  });
  cases.push({
    name: "phone-menu-us-rainforest",
    locale: "en-US",
    timezoneId: US_STYLE_ZONE,
    size: "390,844",
    values: { ...usRainforest, keys: "s" },
  });
  // The Globe tab: Now first, the times of day, the hour slider and Speed. The seasons, the tour and
  // the sky hide, and the menu keeps the height of the Scene tab.
  cases.push({ name: "menu-globe-tab", values: { globe: "", hour: 12, menu: "on", keys: "h" } });
  // The display modes (see src/cells/ and ui/look.js): each mode at cell 3, ASCII at cell 1 and 2,
  // and the Mode tab of the menu.
  for (const mode of ["pixel", "mosaic", "ascii", "dots", "braille"]) {
    cases.push({
      name: `display-${mode}-cell-3`,
      values: { season: "winter", hour: 15, mode: mode, cell: 3 },
    });
  }
  cases.push({
    name: "display-ascii-cell-1",
    values: { season: "winter", hour: 15, mode: "ascii", cell: 1 },
  });
  cases.push({
    name: "display-ascii-cell-2",
    values: { season: "autumn", hour: 12, mode: "ascii", cell: 2 },
  });
  cases.push({
    name: "display-braille-night",
    values: { season: "summer", hour: 23, mode: "braille", cell: 2 },
  });
  cases.push({
    name: "display-mode-tab",
    values: { season: "winter", hour: 15, mode: "ascii", cell: 3, menu: "on", keys: "m" },
  });
  // Other screens: an upright phone (with the rotate hint), an upright tablet, and a phone on its side
  // with the menu.
  // Headless Chrome keeps a page at least 512 wide, so the upright phone is 512 x 1108:
  // the shape of a 390 x 844 phone.
  cases.push({ name: "phone-upright", size: "512,1108", values: { season: "autumn", hour: 12 } });
  cases.push({
    name: "tablet-upright",
    size: "820,1180",
    values: { season: "winter", hour: 12, menu: "on", keys: "h" },
  });
  cases.push({
    name: "phone-sideways",
    size: "844,390",
    values: { season: "spring", hour: 12, menu: "on", keys: "h" },
  });
  // The older couple stops in the middle of each scene from second 6 to 26: on the bench where there is
  // one (see walkers.js), else on the path.
  cases.push({ name: "bench-sit", values: { season: "autumn", hour: 12, seconds: 15 } });
  cases.push({ name: "bench-stop-beach", values: { season: "summer", hour: 12, seconds: 15 } });
  cases.push({
    name: "bench-stop-snow",
    values: { climate: "wet", season: "winter", hour: 12, weather: "snow", seconds: 15 },
  });
  // On the way up to the bench, past the path light, and on the way down, past the tulips.
  cases.push({ name: "bench-walk-light", values: { season: "autumn", hour: 12, seconds: 4.5 } });
  cases.push({ name: "bench-walk-tulips", values: { season: "spring", hour: 12, seconds: 27 } });
  // The boat on its trip (see sailboat.js): sailing in summer, and waiting at the pier on the cape in the
  // join between spring and summer. And the lighthouse flash at night, with its streak on the sea.
  cases.push({ name: "boat-sailing", values: { season: "summer", hour: 12, seconds: 60 } });
  cases.push({
    name: "boat-at-pier",
    values: { tour: "paused", cam: 3.5, hour: 12, seconds: 115 },
  });
  cases.push({ name: "lighthouse-flash", values: { season: "summer", hour: 23, seconds: 4 } });
  // The weather: rain in autumn, snow in spring, an overcast summer day, and a storm at night.
  cases.push({ name: "weather-rain", values: { season: "autumn", hour: 12, weather: "rain" } });
  cases.push({ name: "weather-snow", values: { season: "spring", hour: 12, weather: "snow" } });
  cases.push({
    name: "weather-overcast",
    values: { season: "summer", hour: 12, weather: "overcast" },
  });
  // A partly cloudy day dims the sun and its reflection, and fog at night makes the moon a pale disc.
  cases.push({ name: "weather-cloudy", values: { season: "summer", hour: 12, weather: "cloudy" } });
  // Cloud shadows on a cloudy midday in each season: they shade the ground, and the trees, the flat
  // parts and the people that stand in them (see cloud-shadows.js).
  for (const season of ["spring", "summer", "autumn", "winter"]) {
    for (const seconds of [0, 40, 80]) {
      cases.push({
        name: `cloud-shadows-${season}-${seconds}`,
        values: { season: season, hour: 12, weather: "cloudy", seconds: seconds },
      });
    }
  }
  cases.push({ name: "weather-fog-night", values: { season: "autumn", hour: 23, weather: "fog" } });
  cases.push({
    name: "weather-storm-night",
    values: { season: "winter", hour: 23, weather: "storm" },
  });
  // Fog, and a lightning strike (its moments: getStrike in world/weather/thunder.js).
  cases.push({ name: "weather-fog", values: { season: "autumn", hour: 12, weather: "fog" } });
  // The weather line under the clock with a temperature, as with the network.
  cases.push({
    name: "weather-line",
    values: { season: "winter", hour: 12, weather: "snow", temperature: -3 },
  });
  // A visitor from the US: the clock with PM, °F and mph (see ui/visitor-format.js). On an upright
  // phone, the wider clock must still fit.
  const usValues = { season: "winter", hour: 15.75, weather: "snow", temperature: -3 };
  cases.push({
    name: "weather-line-us",
    locale: "en-US",
    timezoneId: US_STYLE_ZONE,
    values: usValues,
  });
  cases.push({
    name: "phone-upright-us",
    locale: "en-US",
    timezoneId: US_STYLE_ZONE,
    size: "390,844",
    values: usValues,
  });
  // Hail on a summer day: stones in the air, and some that bounce on the front ground.
  cases.push({ name: "weather-hail", values: { season: "summer", hour: 15, weather: "hail" } });
  cases.push({
    name: "weather-lightning",
    values: { season: "summer", hour: 22, weather: "storm", seconds: 13.76 },
  });
  // Rain rings in the joins: on open water on both sides, and fading out toward the winter ice.
  cases.push({
    name: "join-summer-autumn-rain",
    values: { tour: "paused", cam: 0.5, hour: 12, weather: "rain" },
  });
  cases.push({
    name: "join-autumn-winter-rain",
    values: { tour: "paused", cam: 1.5, hour: 12, weather: "rain" },
  });
  // The skyline of a big city: by day in autumn, at night in winter, and through the join next to summer.
  cases.push({ name: "skyline-autumn-day", values: { season: "autumn", hour: 12, skyline: "" } });
  cases.push({ name: "skyline-winter-night", values: { season: "winter", hour: 23, skyline: "" } });
  cases.push({
    name: "skyline-join-spring-summer",
    values: { tour: "paused", cam: 3.5, hour: 12, skyline: "" },
  });
  // The landmarks of famous cities.
  for (const city of [
    "FR/Paris",
    "AU/Sydney",
    "NO/Oslo",
    "TR/Istanbul",
    "GB/London",
    "US/New York",
    "JP/Tokyo",
    "IT/Rome",
    "TR/Ankara",
    "DE/Berlin",
    "IS/Reykjavik",
    "NO/Tromsø",
    "SE/Stockholm",
    "DK/Copenhagen",
    "FI/Helsinki",
    "EE/Tallinn",
    "LV/Riga",
  ]) {
    const cityName = city.split("/")[1];
    cases.push({
      name: `landmark-${cityName.toLowerCase().replace(" ", "-")}`,
      values: { season: "autumn", hour: 12, skyline: city },
    });
  }
  // Cappadocia: a small town gets the rock chimneys, and the balloons fly at sunrise (8:00 in the test
  // autumn, with the sun of Oslo), not at noon and not in the rain.
  const goreme = { place: "TR/Göreme", province: "Nevşehir Province", population: 2000 };
  cases.push({ name: "cappadocia-sunrise", values: { season: "autumn", hour: 8.5, ...goreme } });
  cases.push({ name: "cappadocia-noon", values: { season: "autumn", hour: 12, ...goreme } });
  cases.push({
    name: "cappadocia-sunrise-rain",
    values: { season: "autumn", hour: 8.5, weather: "rain", ...goreme },
  });
  // The building style of a place (see city/building-styles.js), by day and at night.
  for (const city of ["NO/Bergen", "TR/Izmir", "FR/Lyon", "US/Chicago", "JP/Osaka", "PL/Warsaw"]) {
    const cityName = city.split("/")[1].toLowerCase();
    cases.push({
      name: `style-${cityName}-day`,
      values: { season: "autumn", hour: 12, skyline: city },
    });
    cases.push({
      name: `style-${cityName}-night`,
      values: { season: "winter", hour: 23, skyline: city },
    });
  }
  // The mountains by the land of the place (see land.js): low hills on flat land, like Berlin, a bit
  // more like Ås, and the full mountains on steep land, like Bergen. Flat and hills are away from the
  // sea, so their summer is the summer lake. Without ?land= the screenshots have no land facts (no
  // network), so the mountains keep their full height.
  for (const land of ["flat", "hills", "steep"]) {
    cases.push({ name: `land-${land}-summer`, values: { land: land, season: "summer", hour: 12 } });
    cases.push({ name: `land-${land}-winter`, values: { land: land, season: "winter", hour: 12 } });
    cases.push({
      name: `land-${land}-join-summer-autumn`,
      values: { land: land, tour: "paused", cam: 0.5, hour: 12 },
    });
  }
  // Away from the sea (hills, like Ås), summer is the lake with the jetty in place of the beach (see
  // summer-lake.js): at night, in the rain, and in the join from spring.
  cases.push({
    name: "land-hills-summer-night",
    values: { land: "hills", season: "summer", hour: 23 },
  });
  cases.push({
    name: "land-hills-summer-rain",
    values: { land: "hills", season: "summer", hour: 12, weather: "rain" },
  });
  cases.push({
    name: "land-hills-join-spring-summer",
    values: { land: "hills", tour: "paused", cam: 3.5, hour: 12 },
  });
  // The water of the place picks the version of each lake scene (see water.js): by the sea
  // (steep, like Bergen), by a river (river, like Cologne) or with no water near (flat, like Berlin).
  // Each season, the mild winter park, and the joins. In the tropics the bay comes after the fields.
  for (const land of ["steep", "river", "flat"]) {
    for (const season of ["spring", "autumn"]) {
      cases.push({
        name: `water-${land}-${season}`,
        values: { land: land, season: season, hour: 12 },
      });
    }
    cases.push({
      name: `water-${land}-park`,
      values: { land: land, climate: "wet", season: "winter", hour: 12 },
    });
    for (const [join, position] of Object.entries(JOIN_POSITIONS)) {
      cases.push({
        name: `water-${land}-join-${join}`,
        values: { land: land, tour: "paused", cam: position, hour: 12 },
      });
    }
  }
  cases.push({
    name: "water-river-summer-night",
    values: { land: "river", season: "summer", hour: 23 },
  });
  cases.push({
    name: "water-river-autumn-rain",
    values: { land: "river", season: "autumn", hour: 12, weather: "rain" },
  });
  cases.push({
    name: "water-steep-winter-night",
    values: { land: "steep", season: "winter", hour: 23 },
  });
  cases.push({
    name: "water-flat-tropical-join-fields-bay",
    values: { land: "flat", climate: "tropical", tour: "paused", cam: 0.5, hour: 12 },
  });
  cases.push({
    name: "water-river-tropical-join-rainforest-river",
    values: { land: "river", climate: "tropical", tour: "paused", cam: 3.5, hour: 12 },
  });
  // The farm styles by place (see land/farms.js), on flat land with no water near: the Nordic red
  // barn (Oslo, the usual place), and a small place in Italy, the United States, Japan, Poland and Germany.
  for (const place of ["IT/Montalcino", "US/Ames", "JP/Biei", "PL/Kazimierz", "DE/Celle"]) {
    const placeName = place.split("/")[1].toLowerCase();
    cases.push({
      name: `farms-${placeName}`,
      values: { land: "flat", season: "summer", hour: 12, place: place, population: 5000 },
    });
  }
  cases.push({
    name: "farms-nordic-winter-night",
    values: { land: "flat", season: "winter", hour: 17 },
  });
  // A join with fields at night: the farms and the trees of the other side get the night tint too.
  cases.push({
    name: "farms-join-night",
    values: { land: "flat", tour: "paused", cam: 1.5, hour: 23 },
  });
  // The spring trees by place (see spring.js): bird cherry in Oslo (the spring-* cases), cherry in
  // Japan, plum blossom in China, apple blossom in Hardanger, and green trees in London and in a small
  // place with no style of its own.
  cases.push({
    name: "spring-trees-tokyo",
    values: { season: "spring", hour: 12, skyline: "JP/Tokyo" },
  });
  cases.push({
    name: "spring-trees-beijing",
    values: { season: "spring", hour: 12, skyline: "CN/Beijing" },
  });
  cases.push({
    name: "spring-trees-ulvik",
    values: { season: "spring", hour: 12, place: "NO/Ulvik", population: 1000 },
  });
  cases.push({
    name: "spring-trees-london",
    values: { season: "spring", hour: 12, skyline: "GB/London" },
  });
  cases.push({
    name: "spring-trees-small-place",
    values: { season: "spring", hour: 12, place: "BR/Paraty", population: 30000 },
  });
  // The Sydney ferry in front of the Opera House, by day in spring and at night in autumn (lit windows).
  cases.push({
    name: "sydney-ferry-day",
    values: { season: "spring", hour: 12, skyline: "AU/Sydney", seconds: 30 },
  });
  cases.push({
    name: "sydney-ferry-night",
    values: { season: "autumn", hour: 23, skyline: "AU/Sydney", seconds: 30 },
  });
  // In a strong wind, the leafy trees sway: autumn in a storm, at a moment when they lean.
  cases.push({
    name: "trees-in-storm",
    values: { season: "autumn", hour: 12, weather: "storm", seconds: 6 },
  });
  // A shooting star on a clear night, in its flight.
  cases.push({ name: "shooting-star", values: { season: "autumn", hour: 23, seconds: 23.2 } });
  // The ducks on the autumn lake, when they swim in the middle of it.
  cases.push({ name: "ducks", values: { season: "autumn", hour: 12, seconds: 120 } });
  // The hare by day and the fox at night in the winter snow, with their tracks, and a fish in the air
  // over the autumn lake. The gulls fly in every summer day shot.
  cases.push({ name: "animals-hare", values: { season: "winter", hour: 12, seconds: 40 } });
  cases.push({ name: "animals-fox", values: { season: "winter", hour: 23, seconds: 40 } });
  cases.push({ name: "animals-fish", values: { season: "autumn", hour: 12, seconds: 9.35 } });
  cases.push({ name: "animals-squirrel", values: { season: "autumn", hour: 12, seconds: 14.2 } });
  // The squirrel clings to the trunk of the small birch, and climbs down head first.
  cases.push({ name: "animals-squirrel-up", values: { season: "autumn", hour: 12, seconds: 4.8 } });
  cases.push({
    name: "animals-squirrel-down",
    values: { season: "autumn", hour: 12, seconds: 7.1 },
  });
  // The icon sheet: every weather icon big, by day and by night.
  cases.push({ name: "weather-icons", values: { icons: "" } });
  // The favicon sheet: the icon of each season, by day, by night and split, big and at its real sizes.
  cases.push({ name: "favicon-sheet", values: { favicon: "" } });
  // A few fireflies over the spring meadow on a May night (the end of spring in Oslo).
  cases.push({
    name: "fireflies-late-spring",
    values: { season: "spring", hour: 23, date: "2026-05-20", seconds: 3 },
  });
  // In the evening only one group of people walks.
  cases.push({ name: "people-evening", values: { season: "spring", hour: 21, seconds: 20 } });
  // In a storm the boat stays at the lighthouse dock, also at a moment it would be sailing.
  cases.push({
    name: "boat-in-storm",
    values: { season: "summer", hour: 12, weather: "storm", seconds: 60 },
  });
  // The Globe view (see globe.js): the line between day and night over the place, by day and by
  // night, at the equinox, and on an upright phone.
  cases.push({ name: "globe-day", values: { globe: "", hour: 12 } });
  cases.push({ name: "globe-night", values: { globe: "", hour: 23 } });
  cases.push({ name: "globe-equinox-dusk", values: { globe: "", hour: 18, date: "2027-03-20" } });
  cases.push({ name: "globe-phone-upright", size: "512,1108", values: { globe: "", hour: 12 } });
  // The place card stays above the open menu on a phone on its side.
  cases.push({
    name: "globe-phone-sideways-menu",
    size: "844,390",
    values: { globe: "", hour: 12, menu: "on", keys: "h" },
  });
  // The way between the globe and the scene (see globe-transition.js), the same for the way in and
  // the way out: the zoom, the scene half faded in over the globe (also in a display mode), the scene
  // alone with the camera tilted up at the sky, and the camera on its way down at night.
  cases.push({ name: "globe-zoom", values: { season: "winter", hour: 12, transition: 0.9 } });
  cases.push({ name: "globe-fade", values: { season: "winter", hour: 12, transition: 1.33 } });
  cases.push({
    name: "globe-fade-ascii",
    values: { season: "winter", hour: 12, transition: 1.33, mode: "ascii", cell: 2 },
  });
  cases.push({ name: "globe-sink-start", values: { season: "winter", hour: 12, transition: 1.5 } });
  cases.push({ name: "globe-sink-night", values: { season: "autumn", hour: 23, transition: 1.9 } }); // The moon phases in November and December 2026, on an autumn night (see freeze.js for ?date=).
  // A clear test weather shows the widget, with the moon icon in the same phase.
  const moonDates = {
    new: "2026-11-09",
    "waxing-crescent": "2026-11-12",
    "first-quarter": "2026-11-17",
    full: "2026-11-24",
    "last-quarter": "2026-12-01",
    "waning-crescent": "2026-12-05",
  };
  for (const [phase, date] of Object.entries(moonDates)) {
    cases.push({
      name: `moon-${phase}`,
      values: { season: "autumn", hour: 23, date: date, weather: "clear" },
    });
  }
  return cases;
}

// How many old runs stay in OUT_DIR when a new run starts. A run takes about 5 MB.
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
  // The menu shows only in the cases that ask for it (menu: "on").
  const values = { menu: "off", painted: "off", ...testCase.values };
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
  });
  await page.screenshot({ path: path.join(screenshotDir, testCase.name + ".png") });
  await context.close();
  return errors;
}

function getAllCases() {
  return [...getCases(), ...getPaintedCases()];
}

// The cases to take. filterText picks some of them: the cases whose name holds one of its parts, like
// "landmark,style-bergen". Without it, all cases.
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
