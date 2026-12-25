// The line that says who made what is on the screen.
const get = (id) => document.getElementById(id);

function nameDay(day) {
  const date = new Date(`${day}T12:00:00Z`);
  return date.toLocaleDateString("en", { day: "numeric", month: "long", timeZone: "UTC" });
}

// The line waits until it is known if there are clouds, and of which day, so it does not jump. day: null without clouds.
export function showGlobeCredit(day) {
  get("cloud-day").textContent = day === null ? "" : ` and clouds of ${nameDay(day)}`;
  get("globe-credit").classList.add("is-ready");
}

function setLink(element, text, address) {
  element.textContent = text;
  element.href = address;
}

// Names the source of a camera, and says it when the app does not show the whole picture: the license asks for that.
export function showCameraCredit({ source, crop }) {
  setLink(get("picture-source"), source.name, source.link);
  setLink(get("picture-license"), source.license, source.licenseLink);
  get("picture-crop").textContent = crop === undefined ? "" : ", cropped";
}
