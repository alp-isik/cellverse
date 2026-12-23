// The city of a first visit: the one of the visitor when it has paintings of its own, else DEFAULT_CITY. The browser does not
// say where a visitor is before the visitor allows it, so the time zone of the computer has to say it.

// The city of everybody else. It must be in the list.
export const DEFAULT_CITY = "Oslo";

// The cities of painted/cities/cities.js, in the same order, as the geocoding API gives them (see geocoding.js): so the page
// knows the population, the country and the region without the network.
export const START_CITIES = [
  {
    name: "Oslo",
    country: "Norway",
    country_code: "NO",
    admin1: "Oslo",
    latitude: 59.91273,
    longitude: 10.74609,
    population: 580000,
    timezone: "Europe/Oslo",
  },
  {
    name: "London",
    country: "United Kingdom",
    country_code: "GB",
    admin1: "England",
    latitude: 51.50853,
    longitude: -0.12574,
    population: 8961989,
    timezone: "Europe/London",
  },
  {
    name: "Tokyo",
    country: "Japan",
    country_code: "JP",
    admin1: "Tokyo",
    latitude: 35.6895,
    longitude: 139.69171,
    population: 9733276,
    timezone: "Asia/Tokyo",
  },
  {
    name: "Istanbul",
    country: "Türkiye",
    country_code: "TR",
    admin1: "Istanbul",
    latitude: 41.01384,
    longitude: 28.94966,
    population: 15701602,
    timezone: "Europe/Istanbul",
  },
  {
    name: "Paris",
    country: "France",
    country_code: "FR",
    admin1: "Île-de-France",
    latitude: 48.85341,
    longitude: 2.3488,
    population: 2138551,
    timezone: "Europe/Paris",
  },
  {
    name: "New York",
    country: "United States",
    country_code: "US",
    admin1: "New York",
    latitude: 40.71427,
    longitude: -74.00597,
    population: 8804190,
    timezone: "America/New_York",
  },
  {
    name: "Sydney",
    country: "Australia",
    country_code: "AU",
    admin1: "New South Wales",
    latitude: -33.86785,
    longitude: 151.20732,
    population: 5638830,
    timezone: "Australia/Sydney",
  },
];

// timeZone: the one of the computer, like "Europe/Oslo".
export function getStartCity(timeZone, cities = START_CITIES) {
  return (
    cities.find(({ timezone }) => timezone === timeZone) ??
    cities.find(({ name }) => name === DEFAULT_CITY)
  );
}
