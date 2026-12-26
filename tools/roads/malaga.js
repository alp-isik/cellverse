// src/cameras/roads/malaga.json: the traffic cameras of the city of Málaga (Ayuntamiento de Málaga, CC BY-SA), for who looks up their own
// street. Build spain before it: the cameras of the large roads around the city are in that list.
//
// list.csv: https://datosabiertos.malaga.eu/recursos/transporte/trafico/da_camarasTrafico-4326.csv
import { bySharp, readText } from "../road-pictures.js";

// The streets, the address, the place and the picture. A text in quotes can hold a new line.
const CAMERA =
  /,\d+,TV\d+-([^,]*),("[^"]*"|[^,]*),(?:"[^"]*"|[^,]*),POINT \((\S+) (\S+)\),[^\n]*\/(TV-\d+)\.jpg/g;

const nameSpot = (streets) =>
  streets
    .replace(/"|^Situación: /g, "")
    .replace(/\s+/g, " ")
    .replace(/ [–-] /g, " at ")
    .trim()
    .replace(/\.$/, "");

const getId = ([, , , , , id]) => id;

const toRow = ([, name, streets, longitude, latitude, id]) => [
  id,
  "Málaga",
  nameSpot(streets) || nameSpot(name),
  Number(Number(latitude).toFixed(4)),
  Number(Number(longitude).toFixed(4)),
];

export default {
  read: async (folder) => [...(await readText(folder, "list.csv")).matchAll(CAMERA)],
  getId,
  getAddress: (camera) =>
    `https://ctraficomovilidad.malaga.eu/recursos/movilidad/camaras_trafico/${getId(camera)}.jpg`,
  compare: bySharp,
  toRow,
  otherList: "spain",
};
