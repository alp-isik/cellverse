// Cameras: Iceland. Only the views where the land is the main thing, not the road.
import { ICELANDIC_ROADS } from "./sources.js";

const PICTURES = "https://www.vegagerdin.is/vgdata/vefmyndavelar";

const VIEWS = [
  {
    id: "reynisfjall",
    name: "Reynisfjall",
    spot: "A mountain by the village of Vík, Iceland",
    latitude: 63.4543,
    longitude: -19.056,
    view: "reynisfjall_1",
    focus: 0.5,
    isGood: true,
  },
  {
    id: "bulandshofdi",
    name: "Búlandshöfði",
    spot: "The coast of Snæfellsnes, Iceland",
    latitude: 64.942,
    longitude: -23.498,
    view: "bulandshofdi_1",
    focus: 0.6,
    isGood: true,
  },
  {
    id: "lomagnupur",
    name: "Lómagnúpur",
    spot: "A cliff on the black plain of the south, Iceland",
    latitude: 63.9567,
    longitude: -17.4997,
    view: "lomagnupur_1",
    focus: 0.6,
    isGood: true,
  },
  {
    id: "reykjanesviti",
    name: "Reykjanes",
    spot: "The sea at the southwest tip of Iceland",
    latitude: 63.8157,
    longitude: -22.7043,
    view: "reykjanesviti_2",
    focus: 0.75,
    isGood: true,
  },
  {
    id: "laugara",
    name: "Laugará",
    spot: "The Ísafjörður fjord, Westfjords of Iceland",
    latitude: 65.8199,
    longitude: -22.4978,
    view: "laugara_4",
    focus: 0.65,
    isGood: true,
  },
];

export const CAMERAS_OF_ICELAND = VIEWS.map(({ view, ...camera }) => ({
  ...camera,
  before: "at",
  zone: "Atlantic/Reykjavik",
  smallPicture: null,
  fullPicture: `${PICTURES}/${view}.jpg`,
  isImageOnly: true,
  source: ICELANDIC_ROADS,
  // Two black bars with text.
  crop: { top: 6, bottom: 6 },
  isGoodAtNight: false,
}));
