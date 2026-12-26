// src/cameras/roads/catalonia.json: the road cameras of the Government of Catalonia (its open licence for information).
//
// list.xml: https://www.gencat.cat/transit/opendata/cameres.xml, of https://analisi.transparenciacatalunya.cat/d/3tzz-6b9y
import { readText } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

// "Imatges no disponibles" is a small file, and "Servei no disponible" a small picture. A real picture has over 100 KB.
const LEAST_BYTES = 20_000;
const LEAST_WIDTH = 704;
// The camera in Andorra has another owner, and no such address.
const CAMERA =
  /<gml:coordinates[^>]*>([\d.]+),([\d.]+)<(?:(?!<\/gml:featureMember).)*?<cite:carretera>([^<]*)<(?:(?!<\/gml:featureMember).)*?<cite:pk>([\d.]+)<(?:(?!<\/gml:featureMember).)*?<cite:link>(?:http:\/\/mct\.gencat\.cat\/\S*?sctidcam=(\w+)\.gif)?/gs;

function toRow([, east, north, road, km, id]) {
  const [latitude, longitude] = [north, east].map((degrees) => Number(Number(degrees).toFixed(4)));
  const spot = `Road ${road}, km ${Math.round(Number(km))}`;
  return [id, nameTown({ latitude, longitude }), spot, latitude, longitude];
}

const getId = ([, , , , , id]) => id;

export default {
  read: async (folder) =>
    [...(await readText(folder, "list.xml")).matchAll(CAMERA)].filter(
      (camera) => getId(camera) !== undefined,
    ),
  getId,
  getAddress: (camera) =>
    `https://mct.gencat.cat/mct2bo/RenderService?sctidcam=${getId(camera)}.gif`,
  isCard: ({ bytes, width }) => bytes < LEAST_BYTES || width < LEAST_WIDTH,
  isNight: true,
  toRow,
};
