// Test values in the address, like ?season=winter or ?hour=23. All files read and change them here.
// This file loads first, because time.js reads ?hour= as soon as it loads.

// Returns the value of a test value, "" when it has no value (like ?demo), or null when it is not there.
export function getTestValue(name) {
  return new URLSearchParams(window.location.search).get(name);
}

// Changes one value in the address without reloading the page. null removes it.
export function setTestValue(name, value) {
  const params = new URLSearchParams(window.location.search);
  if (value === null) {
    params.delete(name);
  } else {
    params.set(name, value);
  }
  history.replaceState(null, "", "?" + params.toString());
}
