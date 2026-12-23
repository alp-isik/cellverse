// Test values in the address, like ?season=winter or ?hour=23, and what the menu picks in place of them. All files read and
// change them here.
// time.js reads ?hour= when the page starts. ?city= opens a city (see
// city-search.js).

// The address is read many times in each frame, so it is parsed again only when it changes.
let parsedSearch = null;
let parsedParams = null;
// What the visitor picked in the menu, by the same names. It goes before the address, and ends with the page.
const picks = new Map();

// Returns the value of a test value, "" when it has no value (like ?globe), or null when it is not
// there.
export function getTestValue(name) {
  return picks.get(name) ?? getAddressValue(name);
}

function getAddressValue(name) {
  if (window.location.search !== parsedSearch) {
    parsedSearch = window.location.search;
    parsedParams = new URLSearchParams(parsedSearch);
  }
  return parsedParams.get(name);
}

// Changes one value in the address without reloading the page. null removes it. A browser stops a page that changes its address
// too often, so nothing happens when the value is the same.
export function setTestValue(name, value) {
  picks.delete(name);
  if (getAddressValue(name) === value) {
    return;
  }
  const params = new URLSearchParams(window.location.search);
  if (value === null) {
    params.delete(name);
  } else {
    params.set(name, value);
  }
  // The state is for the Back of the browser (see ui/back-button.js).
  history.replaceState(history.state, "", "?" + params.toString());
}

// A pick in the menu, in place of the value in the address. It does not go there, so a page that loads again shows now, and not
// half of the picks: the hour is not there either. null takes the pick and the value away.
export function pickTestValue(name, value) {
  setTestValue(name, null);
  if (value !== null) {
    picks.set(name, value);
  }
}
