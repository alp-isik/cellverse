// What every list of cameras needs: an address in the app for each one, and one camera for each place.
import { EARTH_KM, toSpherePoint } from "../src/globe/sphere.js";

const ONE_PLACE_KM = 1.5;

// "Meri-Lappi, Tornio" gives "meri-lappi-tornio". Letters that are no letter with a mark get their usual spelling.
const LETTERS = { ð: "d", þ: "th", æ: "ae", ø: "o", ß: "ss", ł: "l", đ: "d" };

export function toAddress(words) {
  const plain = words
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Mark}/gu, "");
  return plain
    .replace(/[ðþæøßłđ]/g, (letter) => LETTERS[letter])
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// getWords: the words of the address of a camera. One that is taken already gets a number.
export function giveAddresses(stations, getWords) {
  const taken = new Set();
  return stations.map((station) => {
    const words = toAddress(getWords(station));
    let id = words;
    for (let number = 2; taken.has(id); number++) {
      id = `${words}-${number}`;
    }
    taken.add(id);
    return { id, ...station };
  });
}

export function getKm(a, b) {
  const [from, to] = [a, b].map((place) => toSpherePoint(place.latitude, place.longitude));
  return EARTH_KM * Math.hypot(...from.map((part, i) => part - to[i]));
}

// Of the stations at one place, one with a good view stays, else the first of the list.
export function keepOneForEachPlace(stations, isGood) {
  const kept = [];
  for (const station of [...stations].sort((a, b) => isGood(b) - isGood(a))) {
    if (kept.every((other) => getKm(other, station) >= ONE_PLACE_KM)) {
      kept.push(station);
    }
  }
  return stations.filter((station) => kept.includes(station));
}

export const toRows = (stations) =>
  `[\n${stations.map((station) => JSON.stringify(station)).join(",\n")}\n]\n`;
