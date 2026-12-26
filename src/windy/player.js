// The player of Windy: the last 24 hours of a webcam, a picture every few minutes. It shows its own logo and its own buttons.
export function createWindyPlayer({ name }, address, onNews) {
  const element = document.createElement("iframe");
  element.className = "is-windy";
  element.src = address;
  element.title = `The last day of the webcam in ${name}`;
  element.allow = "fullscreen";
  // The player says nothing to the page. More than that it is here nobody knows.
  element.addEventListener("load", () => onNews("plays"));
  return { element, stop: () => element.remove() };
}
