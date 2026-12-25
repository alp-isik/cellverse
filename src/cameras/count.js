// How many cameras stand on the globe, and in how many countries. Counted from the list, so it is always true.

// Land far away that belongs to a country.
const BELONGS_TO = {
  AX: "FI",
  BM: "GB",
  FK: "GB",
  FO: "DK",
  GF: "FR",
  GI: "GB",
  GL: "DK",
  GP: "FR",
  GU: "US",
  MQ: "FR",
  NC: "FR",
  PF: "FR",
  PR: "US",
  RE: "FR",
  SJ: "NO",
  VI: "US",
};

// The country of a camera is the one that has its time zone: near a border the nearest town may lie on the other side. Antarctica has no
// country.
function countCountries(cameras, places) {
  const byZone = new Map();
  for (const { zone, country } of places) {
    // The most important place comes first.
    if (!byZone.has(zone)) {
      byZone.set(zone, BELONGS_TO[country] ?? country);
    }
  }
  const countries = new Set(cameras.map(({ zone }) => byZone.get(zone)));
  countries.delete(undefined);
  return countries.size;
}

// "731 live cameras in 10 countries"
export const describeCount = (cameras, places) =>
  `${cameras.length.toLocaleString("en")} live cameras in ${countCountries(cameras, places)} countries`;
