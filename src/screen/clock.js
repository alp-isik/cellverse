// Times as text, the same for everybody: 24 hours, and the year first.
const MINUTE_MS = 60 * 1000;
const formats = new Map();

// The clock of a time zone, or null when the browser is older than the zone, such as America/Coyhaique of 2025.
function createFormat(zone) {
  try {
    const parts = { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: zone };
    return new Intl.DateTimeFormat("en-GB", parts);
  } catch {
    return null;
  }
}

// 17:09, or "" for a zone that the browser does not know: no clock is better than a wrong one.
export function formatTime(date, zone) {
  if (!formats.has(zone)) {
    formats.set(zone, createFormat(zone));
  }
  return formats.get(zone)?.format(date) ?? "";
}

// 2026-12-25 17:09:40 UTC
export const formatUtc = (date) => `${date.toISOString().slice(0, 19).replace("T", " ")} UTC`;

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
