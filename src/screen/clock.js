// Times as text. The clock follows the browser of the visitor: 14:05 or 2:05 PM.
const MINUTE_MS = 60 * 1000;
const formats = new Map();

export function formatTime(date, zone) {
  if (!formats.has(zone)) {
    const parts = { hour: "numeric", minute: "2-digit", timeZone: zone };
    formats.set(zone, new Intl.DateTimeFormat(undefined, parts));
  }
  return formats.get(zone).format(date);
}

export function formatAge(ms) {
  const minutes = Math.max(0, Math.floor(ms / MINUTE_MS));
  if (minutes < 1) {
    return "just now";
  }
  if (minutes < 60) {
    return minutes === 1 ? "1 minute ago" : `${minutes} minutes ago`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 48) {
    return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
  }
  return `${Math.floor(hours / 24)} days ago`;
}
