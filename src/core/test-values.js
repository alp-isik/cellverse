// Test values in the address, like ?season=winter or ?hour=23. All files read and change them here.
// time.js reads ?hour= when the page starts. ?city= opens a city (see
// city-search.js).

// The address is read many times in each frame, so it is parsed again only when it changes.
let parsedSearch = null;
let parsedParams = null;

// Returns the value of a test value, "" when it has no value (like ?globe), or null when it is not
// there.
export function getTestValue(name) {
  if (window.location.search !== parsedSearch) {
    parsedSearch = window.location.search;
    parsedParams = new URLSearchParams(parsedSearch);
  }
  return parsedParams.get(name);
}

// Changes one value in the address without reloading the page. null removes it. A browser stops a page that changes its address
// too often, so nothing happens when the value is the same.
export function setTestValue(name, value) {
  if (getTestValue(name) === value) {
    return;
  }
  const params = new URLSearchParams(window.location.search);
  if (value === null) {
    params.delete(name);
  } else {
    params.set(name, value);
  }
  history.replaceState(null, "", "?" + params.toString());
}
