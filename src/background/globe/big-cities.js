// The big cities that get a dot and a name on the Globe view (see ui/globe-city-buttons.js): capitals
// and the best-known cities, spread over the world. A click on one opens its scene like a city from
// the search, so each city has the fields of a geocoding answer (see place/geocoding.js): the name,
// the country and its code, the place, the time zone and about how many people live in the city.
// labelSide puts the name on the left of the dot where a city to the east would cover it.

// prettier-ignore
export const BIG_CITIES = [
  // East and Southeast Asia
  { name: "Tokyo", country: "Japan", country_code: "JP", latitude: 35.69, longitude: 139.69, timezone: "Asia/Tokyo", population: 14000000, labelSide: "right" },
  { name: "Beijing", country: "China", country_code: "CN", latitude: 39.91, longitude: 116.4, timezone: "Asia/Shanghai", population: 21500000, labelSide: "right" },
  { name: "Shanghai", country: "China", country_code: "CN", latitude: 31.22, longitude: 121.46, timezone: "Asia/Shanghai", population: 24900000, labelSide: "right" },
  { name: "Bangkok", country: "Thailand", country_code: "TH", latitude: 13.75, longitude: 100.5, timezone: "Asia/Bangkok", population: 8300000, labelSide: "right" },
  { name: "Singapore", country: "Singapore", country_code: "SG", latitude: 1.29, longitude: 103.85, timezone: "Asia/Singapore", population: 5900000, labelSide: "right" },
  { name: "Jakarta", country: "Indonesia", country_code: "ID", latitude: -6.21, longitude: 106.85, timezone: "Asia/Jakarta", population: 10600000, labelSide: "right" },
  { name: "Manila", country: "Philippines", country_code: "PH", latitude: 14.6, longitude: 120.98, timezone: "Asia/Manila", population: 1800000, labelSide: "right" },
  // South and West Asia
  { name: "Delhi", country: "India", country_code: "IN", latitude: 28.65, longitude: 77.23, timezone: "Asia/Kolkata", population: 11000000, labelSide: "right" },
  { name: "Mumbai", country: "India", country_code: "IN", latitude: 19.07, longitude: 72.88, timezone: "Asia/Kolkata", population: 12400000, labelSide: "right" },
  { name: "Dubai", country: "United Arab Emirates", country_code: "AE", latitude: 25.08, longitude: 55.31, timezone: "Asia/Dubai", population: 3500000, labelSide: "left" },
  { name: "Istanbul", country: "Turkey", country_code: "TR", latitude: 41.01, longitude: 28.95, timezone: "Europe/Istanbul", population: 15500000, labelSide: "right" },
  // Europe
  { name: "Moscow", country: "Russia", country_code: "RU", latitude: 55.75, longitude: 37.62, timezone: "Europe/Moscow", population: 12600000, labelSide: "right" },
  { name: "London", country: "United Kingdom", country_code: "GB", latitude: 51.51, longitude: -0.13, timezone: "Europe/London", population: 8900000, labelSide: "left" },
  { name: "Paris", country: "France", country_code: "FR", latitude: 48.85, longitude: 2.35, timezone: "Europe/Paris", population: 2100000, labelSide: "right" },
  { name: "Rome", country: "Italy", country_code: "IT", latitude: 41.89, longitude: 12.51, timezone: "Europe/Rome", population: 2800000, labelSide: "right" },
  { name: "Berlin", country: "Germany", country_code: "DE", latitude: 52.52, longitude: 13.41, timezone: "Europe/Berlin", population: 3700000, labelSide: "right" },
  { name: "Madrid", country: "Spain", country_code: "ES", latitude: 40.42, longitude: -3.7, timezone: "Europe/Madrid", population: 3300000, labelSide: "left" },
  { name: "Oslo", country: "Norway", country_code: "NO", latitude: 59.91, longitude: 10.75, timezone: "Europe/Oslo", population: 1082575, labelSide: "right" },
  // Africa
  { name: "Cairo", country: "Egypt", country_code: "EG", latitude: 30.06, longitude: 31.25, timezone: "Africa/Cairo", population: 10000000, labelSide: "right" },
  { name: "Lagos", country: "Nigeria", country_code: "NG", latitude: 6.45, longitude: 3.39, timezone: "Africa/Lagos", population: 9000000, labelSide: "right" },
  { name: "Nairobi", country: "Kenya", country_code: "KE", latitude: -1.28, longitude: 36.82, timezone: "Africa/Nairobi", population: 4400000, labelSide: "right" },
  { name: "Johannesburg", country: "South Africa", country_code: "ZA", latitude: -26.2, longitude: 28.04, timezone: "Africa/Johannesburg", population: 5600000, labelSide: "right" },
  // The Americas
  { name: "New York", country: "United States", country_code: "US", latitude: 40.71, longitude: -74.01, timezone: "America/New_York", population: 8300000, labelSide: "right" },
  { name: "Chicago", country: "United States", country_code: "US", latitude: 41.85, longitude: -87.65, timezone: "America/Chicago", population: 2700000, labelSide: "left" },
  { name: "Los Angeles", country: "United States", country_code: "US", latitude: 34.05, longitude: -118.24, timezone: "America/Los_Angeles", population: 3900000, labelSide: "right" },
  { name: "Mexico City", country: "Mexico", country_code: "MX", latitude: 19.43, longitude: -99.13, timezone: "America/Mexico_City", population: 9200000, labelSide: "right" },
  { name: "Lima", country: "Peru", country_code: "PE", latitude: -12.04, longitude: -77.03, timezone: "America/Lima", population: 8800000, labelSide: "left" },
  { name: "São Paulo", country: "Brazil", country_code: "BR", latitude: -23.55, longitude: -46.64, timezone: "America/Sao_Paulo", population: 11400000, labelSide: "right" },
  { name: "Buenos Aires", country: "Argentina", country_code: "AR", latitude: -34.61, longitude: -58.38, timezone: "America/Argentina/Buenos_Aires", population: 3100000, labelSide: "right" },
  // Oceania
  { name: "Sydney", country: "Australia", country_code: "AU", latitude: -33.87, longitude: 151.21, timezone: "Australia/Sydney", population: 4600000, labelSide: "right" },
];
