// The plain live videos of YouTube: a square, a road, a railway or a ski lift, live. They fill the globe, and the search finds them, but
// random and the tour go only to the ones where something happens (../cameras/happenings.js). The list loads after the globe stands.
//
// more-films.json has a row for each: [youtube, name, spot, latitude, longitude, zone, by]. What the parts mean stands in films.js.
import { isLit } from "../cameras/happenings.js";
import { toFilm } from "./films.js";

const START = "live-";
const YOUTUBE_ID = /^[\w-]{11}$/;

// If an address can be one of these. A film of films.js has a name in its address, and some names look the same.
export const looksLikeMoreFilm = (address) =>
  address.startsWith(START) && YOUTUBE_ID.test(address.slice(START.length));

export async function loadMoreFilms() {
  const { default: rows } = await import("./more-films.json");
  return rows.map(([youtube, name, spot, latitude, longitude, zone, by]) => ({
    ...toFilm({ id: START + youtube, name, spot, latitude, longitude, zone, youtube, by }),
    isGood: false,
    isGoodAtNight: isLit(START + youtube),
  }));
}
