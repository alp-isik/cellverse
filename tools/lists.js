// All cameras and live videos of the app, and how many it has for each part of the filter.
import { loadCameras } from "../src/cameras/cameras.js";
import { ROAD_COUNTRY_NAMES, loadRoads } from "../src/cameras/roads/roads.js";
import { FILMS } from "../src/films/films.js";
import { loadMoreFilms } from "../src/films/more-films.js";

// { pictures, films }: the cameras with a picture, and the live videos.
export async function loadAllLists() {
  const [cameras, moreFilms, ...roads] = await Promise.all([
    loadCameras(),
    loadMoreFilms(),
    ...ROAD_COUNTRY_NAMES.map(loadRoads),
  ]);
  return { pictures: [...cameras.all, ...roads.flat()], films: [...FILMS, ...moreFilms] };
}

// { all, pictures, films }
export async function countLists() {
  const lists = await loadAllLists();
  const [pictures, films] = [lists.pictures.length, lists.films.length];
  return { all: pictures + films, pictures, films };
}
