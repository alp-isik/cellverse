// src/cameras/roads/luxembourg.json: the cameras of the motorways of Luxembourg (CC0).
//
// list.kml: https://www.cita.lu/kml/cameras.kml, of https://data.public.lu/fr/datasets/cita-cameras-autoroute/
import { readText } from "../road-pictures.js";
import { nameTown } from "../road-rows.js";

// "Cette caméra est momentanément indisponible".
const CARD_WIDTH = 159;
const PLACEMARK =
  /<Placemark id="camera_(\d+)">\s*<name>(A\d+) - .*?<coordinates>([\d.]+),([\d.]+)/gs;

function toRow([, id, road, east, north]) {
  const [latitude, longitude] = [north, east].map((degrees) => Number(Number(degrees).toFixed(4)));
  return [id, nameTown({ latitude, longitude }), `Motorway ${road}`, latitude, longitude];
}

export default {
  read: async (folder) => [...(await readText(folder, "list.kml")).matchAll(PLACEMARK)],
  getId: ([, id]) => id,
  getAddress: ([, id]) => `https://www.cita.lu/info_trafic/cameras/images/cccam_${id}.jpg`,
  isCard: ({ width }) => width === CARD_WIDTH,
  isNight: true,
  toRow,
};
