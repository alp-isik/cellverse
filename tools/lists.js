// How many cameras and live videos the app has, for each part of the filter: { all, pictures, films }.
import { loadCameras } from "../src/cameras/cameras.js";
import { ROAD_COUNTRY_NAMES, loadRoads } from "../src/cameras/roads/roads.js";
import { FILMS } from "../src/films/films.js";
import { loadMoreFilms } from "../src/films/more-films.js";

export async function countLists() {
  const [cameras, moreFilms, ...roads] = await Promise.all([
    loadCameras(),
    loadMoreFilms(),
    ...ROAD_COUNTRY_NAMES.map(loadRoads),
  ]);
  const pictures = cameras.all.length + roads.flat().length;
  const films = FILMS.length + moreFilms.length;
  return { all: pictures + films, pictures, films };
}
