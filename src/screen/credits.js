// The line that says who made what is on the screen.
const get = (id) => document.getElementById(id);

// Names the day of the clouds, once they are there.
export function showCloudDay(day) {
  const date = new Date(`${day}T12:00:00Z`);
  const text = date.toLocaleDateString("en", { day: "numeric", month: "long", timeZone: "UTC" });
  get("cloud-day").textContent = ` and clouds of ${text}`;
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
