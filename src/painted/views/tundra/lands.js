// The coasts near the poles, and who is at home at which one. A place gets the animals that really live there: never a
// polar bear beside a penguin.

// coast: what stands behind the bay, or null for the open horizon. bergs: the ice that floats in the bay. home: the houses or
// the station. whale: which one comes up in summer. hasSled: people travel with dogs. hasBears: they walk on the sea ice.
const LANDS = {
  greenland: {
    coast: "fjordCoast",
    bergs: ["bergArch", "bergFin", "bergLow", "bergTable"],
    home: "settlement",
    whale: "humpback",
  },
  svalbard: {
    coast: "fjordCoast",
    bergs: ["bergLow", "bergFin", "bergLow"],
    home: "settlement",
    whale: "beluga",
    hasBears: true,
    hasWalruses: true,
  },
  baffin: {
    coast: "fjordCoast",
    bergs: ["bergFin", "bergArch", "bergLow"],
    home: "settlement",
    whale: "beluga",
    hasBears: true,
    hasGeese: true,
  },
  lowland: { coast: null, bergs: [], home: "settlement", whale: "beluga", hasGeese: true },
  // Inland tundra has lakes, with no whale and no iceberg in them.
  inland: { coast: null, bergs: [], home: "settlement", whale: null, isInland: true },
  antarctica: {
    coast: "iceCoast",
    bergs: ["bergTable", "bergArch", "bergLow", "bergFin"],
    home: "station",
    whale: "humpback",
    isSouth: true,
  },
  // The high ice in the middle of Antarctica has no sea, no rock and no animal.
  iceCap: { coast: null, bergs: [], home: "station", whale: null, isSouth: true, isIceCap: true },
};

export function getLand({ latitude, longitude }, waterKind = "sea") {
  if (latitude < 0) {
    const isInland = latitude < -60 && (waterKind !== "sea" || latitude < -79);
    return isInland ? "iceCap" : "antarctica";
  }
  if (waterKind !== "sea") {
    return "inland";
  }
  if (latitude > 76 && longitude > 5 && longitude < 35) {
    return "svalbard";
  }
  // Baffin Island lies west of Davis Strait, and Greenland reaches farther west in the north.
  const isWestOfStrait = longitude < (latitude > 75 ? -73.5 : -60);
  if (latitude > 59 && longitude < -10 && !isWestOfStrait) {
    return "greenland";
  }
  return latitude > 61.5 && longitude > -90 && longitude < -60 ? "baffin" : "lowland";
}

// The bears of the lowland come down to Hudson Bay, but not to the south of Alaska or Siberia.
const hasLowlandBears = ({ latitude, longitude }) =>
  latitude > (longitude > -100 && longitude < -75 ? 56 : 65);

const isInBox = ({ latitude, longitude }, [south, north, west, east]) =>
  latitude > south && latitude < north && longitude > west && longitude < east;
// In the north of Canada, at Kangerlussuaq, and in the north and the north-east of Greenland.
const MUSK_OX_LANDS = [
  [66, 84, -141, -85],
  [66.4, 67.6, -52.5, -48],
  [74, 84, -75, -10],
  [69, 84, -30, -10],
];

// The land of a place, with what only a part of it has. waterKind: see getWaterKind in place/land.js.
export function getHome({ place, waterKind }) {
  const land = getLand(place, waterKind);
  const home = {
    ...LANDS[land],
    hasMuskOxen: MUSK_OX_LANDS.some((box) => isInBox(place, box)),
  };
  if (land === "greenland") {
    // Sled dogs live only north of the Arctic Circle and in the east. Bears come in the far north and in the east.
    const isEast = place.longitude > -43;
    return {
      ...home,
      hasSled: isEast || place.latitude > 66,
      hasBears: isEast || place.latitude > 72,
    };
  }
  return land === "lowland" ? { ...home, hasBears: hasLowlandBears(place) } : home;
}
