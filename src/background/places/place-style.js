// The one rule that picks how a place looks: every place looks like itself (see CLAUDE.md).
// A style table has 4 levels: cities, countries, regions and a general style. pickPlaceStyle takes the
// most exact one there is for the place: its city, then its country, then its region, then the
// general style. city is a geocoding answer (see core/geocoding.js), or null when the place is not
// known.

// The region of each country, by its country code. A country that is not in the list has no region,
// so it gets its own style or the general one.
const COUNTRY_REGIONS = {
  nordic: ["NO", "SE", "DK", "FI", "IS"],
  "western-europe": ["GB", "IE", "FR", "BE", "NL", "LU", "DE", "AT", "CH"],
  "southern-europe": ["IT", "ES", "PT", "GR", "MT", "CY", "HR", "SI"],
  "eastern-europe": ["PL", "CZ", "SK", "HU", "RO", "BG", "RS", "UA", "BY", "LT", "LV", "EE", "RU"],
  "middle-east": ["TR", "IR", "IQ", "SY", "JO", "LB", "IL", "SA", "AE", "QA", "KW", "OM", "BH", "YE", "EG"],
  "east-asia": ["JP", "KR", "CN", "TW", "HK", "MO", "MN"],
  "north-america": ["US", "CA"],
};

// The geocoding API marks a capital with this feature code.
const CAPITAL_FEATURE_CODE = "PPLC";

// The country code of a place, like "NO", or "" when it is not known.
export function getCountryCode(city) {
  if (city === null || city.country_code === undefined) {
    return "";
  }
  return city.country_code.toUpperCase();
}

// The region of a place, a key of COUNTRY_REGIONS, or "" when it has none.
export function getRegion(city) {
  const countryCode = getCountryCode(city);
  for (const [region, countryCodes] of Object.entries(COUNTRY_REGIONS)) {
    if (countryCodes.includes(countryCode)) {
      return region;
    }
  }
  return "";
}

// True when the place is the capital of its country.
export function isCapital(city) {
  if (city === null || city.feature_code !== CAPITAL_FEATURE_CODE) {
    return false;
  }
  return true;
}

// The key of a city in a style table, like "NO/Bergen". The country is part of it, because many
// cities share a name (Paris in France and Paris in Texas).
export function getCityKey(city) {
  return getCountryCode(city) + "/" + city.name;
}

// The style for a place from a table { cities, countries, regions, general }: the city's own style,
// or else its country's, or else its region's, or else the general one.
export function pickPlaceStyle(styleTable, city) {
  if (city === null) {
    return styleTable.general;
  }
  const cityStyle = styleTable.cities[getCityKey(city)];
  if (cityStyle !== undefined) {
    return cityStyle;
  }
  const countryStyle = styleTable.countries[getCountryCode(city)];
  if (countryStyle !== undefined) {
    return countryStyle;
  }
  const regionStyle = styleTable.regions[getRegion(city)];
  if (regionStyle !== undefined) {
    return regionStyle;
  }
  return styleTable.general;
}
