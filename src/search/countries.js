// The names of the countries. The browser knows them by their two letters, here stands only what it cannot say.

// What people also type for them.
const OTHER_NAMES = {
  AE: "UAE Emirates",
  CD: "DRC Congo Kinshasa",
  CI: "Ivory Coast",
  CZ: "Czech Republic",
  GB: "UK Great Britain England Scotland Wales",
  MM: "Burma",
  NL: "Holland",
  TR: "Turkey",
  US: "USA America",
};
// "Meanwhile in the Netherlands."
const WITH_THE = "AE BS CD CF CG CK DO FK FO GB GM IM KM KY MH MP MV NL PH SB SC TC US VG VI".split(
  " ",
);

const names = new Intl.DisplayNames(["en"], { type: "region" });

export const getCountryName = (country) => names.of(country);
export const getOtherNames = (country) => OTHER_NAMES[country] ?? "";
export const nameInText = (country) =>
  WITH_THE.includes(country) ? `the ${getCountryName(country)}` : getCountryName(country);
