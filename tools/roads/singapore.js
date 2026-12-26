// src/cameras/roads/singapore.json: the traffic cameras of the Land Transport Authority (Singapore Open Data Licence).
//
// list.json: https://api.data.gov.sg/v1/transport/traffic-images
import { readList } from "../road-pictures.js";

// The list has only numbers. The signs in each picture say what it shows.
const SPOTS = {
  2701: "The Causeway to Johor",
  2702: "Woodlands Checkpoint",
  2704: "Bukit Timah Expressway at Woodlands Avenue 3",
  4703: "Tuas Second Link, the bridge to Johor",
  4712: "Ayer Rajah Expressway at Tuas",
  4713: "Tuas Checkpoint",
  4798: "Sentosa Gateway, looking to Telok Blangah",
  4799: "Sentosa Gateway, looking to Sentosa",
};

const toFour = (degrees) => Number(degrees.toFixed(4));

const toRow = ({ camera_id: id, location: { latitude, longitude } }) => [
  id,
  "Singapore",
  SPOTS[id],
  toFour(latitude),
  toFour(longitude),
];

export default {
  read: async (folder) => (await readList(folder, "list.json")).items[0].cameras,
  toRow,
};
