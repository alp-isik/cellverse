// The time of the year in a painted view: how far a season has come at a place, and what it does to the picture.

import { describe, expect, it } from "vitest";
import { getSeason } from "../src/painted/engine/season.js";
import {
  getDryness,
  getGreenWinterStage,
  getHighLandYear,
  getLowWater,
  getNorthMonth,
  getSeasonShare,
  getStage,
  getSteppeYear,
  getTundraYear,
} from "../src/painted/season-stage.js";

// The months of a place like Oslo: winter from November to March, summer from June to August.
const MONTHS =
  "winter winter winter spring spring summer summer summer autumn autumn winter winter".split(" ");

describe("getSeasonShare", () => {
  it("counts the months of the season, also over the new year", () => {
    expect(getSeasonShare(MONTHS, "winter", 10, 0)).toBe(0);
    expect(getSeasonShare(MONTHS, "winter", 0, 0.5)).toBe(0.5);
    expect(getSeasonShare(MONTHS, "winter", 2, 1)).toBe(1);
    expect(getSeasonShare(MONTHS, "summer", 6, 0.5)).toBe(0.5);
  });

  it("is the middle for a season that is not now, all year long, or while the climate is not known", () => {
    expect(getSeasonShare(MONTHS, "summer", 0, 0.9)).toBe(0.5);
    expect(getSeasonShare(Array(12).fill("summer"), "summer", 3, 0.9)).toBe(0.5);
    expect(getSeasonShare(null, "winter", 0, 0.9)).toBe(0.5);
  });
});

describe("getStage", () => {
  it("shows each season like itself in its middle", () => {
    expect(getStage("summer", 0.5)).toBeCloseTo(1);
    expect(getStage("autumn", 0.5)).toBeCloseTo(2);
    expect(getStage("winter", 0.5)).toBeCloseTo(4);
  });

  it("starts the winter with the first snow, and melts some of it at its end", () => {
    expect(getStage("winter", 0)).toBeCloseTo(3);
    expect(getStage("winter", 1)).toBeCloseTo(3.4);
  });

  it("stays the same all through a mild winter", () => {
    expect(getStage("mildWinter", 0)).toBe(getStage("mildWinter", 1));
  });
});

describe("getDryness", () => {
  // The rain of each month in mm, from the climate grid.
  const BAMAKO = [0, 0, 0, 4, 32, 88, 196, 268, 164, 48, 0, 0];
  const NAIROBI = [28, 40, 72, 148, 100, 60, 20, 32, 24, 60, 104, 68];
  const UBUD = [416, 356, 304, 232, 152, 100, 88, 48, 84, 96, 280, 428];
  const getMiddle = (rain, month) => getDryness(rain, month, 0.5).dry;

  it("is dry all year where it never rains", () => {
    expect(getDryness(new Array(12).fill(0), 3, 0.5)).toEqual({ dry: 1, isDrying: false });
  });

  it("is green in the rains of August and gold from December to May in Bamako", () => {
    expect(getMiddle(BAMAKO, 7)).toBe(0);
    for (const month of [11, 0, 1, 2, 3]) {
      expect(getMiddle(BAMAKO, month)).toBe(1);
    }
  });

  it("knows if the land gets drier or greener", () => {
    expect(getDryness(BAMAKO, 9, 0.9).isDrying).toBe(true);
    expect(getDryness(BAMAKO, 5, 0.9).isDrying).toBe(false);
  });

  it("gives Nairobi its 2 green seasons, in April and in November", () => {
    expect(getMiddle(NAIROBI, 3)).toBe(0);
    expect(getMiddle(NAIROBI, 10)).toBe(0);
    expect(getMiddle(NAIROBI, 1)).toBeGreaterThan(0.5);
    expect(getMiddle(NAIROBI, 8)).toBeGreaterThan(0.7);
  });

  it("stays green all year where it always rains", () => {
    for (let month = 0; month < 12; month++) {
      expect(getMiddle(UBUD, month)).toBeLessThan(0.25);
    }
  });

  it("changes a little from one day to the next, also over the new year", () => {
    let before = getDryness(NAIROBI, 11, 1).dry;
    for (let day = 0; day < 365; day++) {
      const month = Math.floor(day / 30.42);
      const { dry } = getDryness(NAIROBI, month, day / 30.42 - month);
      expect(Math.abs(dry - before)).toBeLessThan(0.11);
      before = dry;
    }
  });
});

describe("getGreenWinterStage", () => {
  it("is young and green in January, and ripe from May to September", () => {
    expect(getGreenWinterStage(0)).toBe(0);
    expect(getGreenWinterStage(0.5)).toBeLessThan(0.1);
    for (const month of [4.5, 6, 8.5]) {
      expect(getGreenWinterStage(month)).toBe(1);
    }
    expect(getGreenWinterStage(11)).toBeLessThan(0.2);
  });

  it("is on its way in March and in October", () => {
    for (const month of [2.2, 10]) {
      expect(getGreenWinterStage(month)).toBeGreaterThan(0.2);
      expect(getGreenWinterStage(month)).toBeLessThan(0.8);
    }
  });
});

describe("getLowWater", () => {
  it("is at its lowest where it never rains", () => {
    expect(getLowWater(new Array(12).fill(0), 3, 0.5)).toBe(1);
  });

  const MANAUS = [288, 300, 388, 368, 276, 152, 80, 72, 108, 156, 192, 304];
  const KUCHING = [428, 376, 288, 296, 272, 204, 200, 192, 244, 324, 348, 440];

  it("lets the river of Manaus fall some months after the rain, with sandbanks in October", () => {
    expect(getLowWater(MANAUS, 3, 0.5)).toBe(0);
    expect(getLowWater(MANAUS, 5, 0.5)).toBe(0);
    expect(getLowWater(MANAUS, 9, 0.5)).toBeGreaterThan(0.9);
    expect(getLowWater(MANAUS, 0, 0.5)).toBeLessThan(0.1);
  });

  it("keeps the river of Kuching high in most months", () => {
    const low = Array.from({ length: 12 }, (_, month) => getLowWater(KUCHING, month, 0.5));
    expect(low.filter((value) => value === 0).length).toBeGreaterThanOrEqual(8);
    expect(Math.max(...low)).toBeLessThan(0.6);
  });
});

describe("getNorthMonth", () => {
  it("counts from January in the north, and from July in the south", () => {
    expect(getNorthMonth(10, 0.5, 38)).toBe(10.5);
    expect(getNorthMonth(4, 0.5, -32)).toBe(10.5);
    expect(getNorthMonth(7, 0, -32)).toBe(1);
  });
});

describe("getSeason", () => {
  it("gives the summer green trees, no snow and no ice", () => {
    expect(getSeason({ at: 1 })).toMatchObject({
      fallen: 0,
      turned: 0,
      snow: 0,
      ice: 0,
      isWarm: true,
    });
  });

  it("gives deep winter snow, ice and bare trees", () => {
    expect(getSeason({ at: 4 })).toMatchObject({ fallen: 1, snow: 1, ice: 1, isWarm: false });
  });

  it("gives a mild winter bare trees, but no snow and no ice", () => {
    expect(getSeason({ at: 2.5, isMild: true })).toMatchObject({ fallen: 1, snow: 0, ice: 0 });
  });

  it("keeps water open that cannot freeze", () => {
    expect(getSeason({ at: 4, canFreeze: false }).ice).toBe(0);
  });

  it("lays fresh snow on a green meadow, and takes nothing away from a deep winter", () => {
    expect(getSeason({ at: 1, snowfall: 0.5 }).snow).toBe(0.5);
    expect(getSeason({ at: 4, snowfall: 0.5 }).snow).toBe(1);
  });
});

describe("getSteppeYear", () => {
  // From the climate grid, like in climate.test.js.
  const ANKARA = [
    [1.9, 4.6, 7.5, 12.3, 17, 21.2, 25, 25.1, 20.7, 13.7, 7.6, 3.1],
    [76, 48, 60, 36, 60, 44, 4, 12, 12, 36, 32, 60],
  ];
  const ULAANBAATAR = [
    [-22.4, -18.4, -7.1, 2.7, 9.7, 16.2, 18.5, 15.9, 9.3, 0.4, -11.8, -19.7],
    [4, 4, 12, 16, 36, 52, 68, 64, 36, 16, 12, 4],
  ];
  const ASTANA = [
    [-16.7, -15.3, -5.8, 6.8, 13.5, 19.4, 19.9, 19, 12.2, 3.9, -6.3, -12.5],
    [20, 16, 32, 28, 32, 44, 64, 32, 24, 36, 36, 32],
  ];
  const getMiddle = (place, month) => getSteppeYear(...place, month, 0.5);

  it("is green in April and gold from July in Ankara", () => {
    expect(getMiddle(ANKARA, 2).dry).toBe(1);
    expect(getMiddle(ANKARA, 3).dry).toBe(0);
    expect(getMiddle(ANKARA, 5).dry).toBeLessThan(0.4);
    expect(getMiddle(ANKARA, 6).dry).toBe(1);
    // The rain of October comes too late.
    expect(getMiddle(ANKARA, 9).dry).toBe(1);
  });

  it("is green in the rainy summer of Ulaanbaatar, and gold in September", () => {
    expect(getMiddle(ULAANBAATAR, 3).dry).toBe(1);
    expect(getMiddle(ULAANBAATAR, 6).dry).toBeLessThan(0.4);
    expect(getMiddle(ULAANBAATAR, 9).dry).toBe(1);
  });

  it("gets drier from month to month until the winter", () => {
    const months = [4, 5, 6, 7, 8, 9].map((month) => getMiddle(ASTANA, month).dry);
    expect(months).toEqual([...months].sort((a, b) => a - b));
  });

  it("has ice in a hard frost, deep snow in Astana and a thin one in Ankara and Ulaanbaatar", () => {
    expect(getMiddle(ULAANBAATAR, 0).frost).toBe(1);
    expect(getMiddle(ANKARA, 0).frost).toBe(0);
    expect(getMiddle(ASTANA, 0).mostSnow).toBe(4);
    expect(getMiddle(ANKARA, 0).mostSnow).toBeLessThan(3.2);
    expect(getMiddle(ULAANBAATAR, 0).mostSnow).toBeLessThan(3.7);
  });

  it("works in the south, where the year starts in July", () => {
    const turn = (values) => [...values.slice(6), ...values.slice(0, 6)];
    const south = ANKARA.map(turn);
    expect(getMiddle(south, 9).dry).toBe(0);
    expect(getMiddle(south, 0).dry).toBe(1);
  });
});

describe("getHighLandYear", () => {
  // From the climate grid, like in climate.test.js.
  const LA_PAZ = [
    [9, 9, 9, 8, 8, 7, 6, 7, 8, 9, 10, 10],
    [144, 132, 108, 52, 24, 16, 20, 24, 40, 68, 64, 132],
    { latitude: -16.5, longitude: -68.15 },
  ];
  const LHASA = [
    [-4, 0, 3, 7, 12, 17, 17, 16, 14, 8, 1, -1],
    [12, 12, 32, 60, 80, 120, 200, 172, 144, 68, 20, 16],
    { latitude: 29.65, longitude: 91.1 },
  ];
  // The grid has much more rain than really falls in Leh.
  const LEH = [
    [-15, -12, -8, -4, 1, 7, 14, 16, 10, 1, -8, -14],
    [32, 48, 40, 48, 48, 48, 48, 60, 44, 20, 28, 20],
    { latitude: 34.16, longitude: 77.58 },
  ];
  const BOGOTA = [
    [14, 14, 14, 14, 14, 13, 13, 13, 14, 14, 14, 14],
    [80, 120, 156, 196, 132, 64, 60, 36, 44, 124, 172, 96],
    { latitude: 4.61, longitude: -74.08 },
  ];
  const getMiddle = (place, month) => getHighLandYear(...place, month, 0.5);

  it("is green in the rainy months, which are January in La Paz and August in Lhasa", () => {
    expect(getMiddle(LA_PAZ, 0).dry).toBe(0);
    expect(getMiddle(LA_PAZ, 6).dry).toBe(1);
    expect(getMiddle(LHASA, 0).dry).toBe(1);
    expect(getMiddle(LHASA, 7).dry).toBe(0);
  });

  it("is bare all year in the rain shadow of Ladakh, and never bare near the equator", () => {
    for (let month = 0; month < 12; month++) {
      expect(getMiddle(LEH, month).dry).toBe(1);
      expect(getMiddle(BOGOTA, month).dry).toBeLessThan(0.3);
    }
  });

  it("freezes the lake in Leh, a bit of it in Lhasa and never in La Paz", () => {
    expect(getMiddle(LEH, 0).frost).toBe(1);
    expect(getMiddle(LHASA, 0).frost).toBeGreaterThan(0);
    expect(getMiddle(LHASA, 0).frost).toBeLessThan(0.3);
    expect(getMiddle(LA_PAZ, 6).frost).toBe(0);
  });

  it("has only thin snow in the dry frost of Leh, and none in La Paz", () => {
    expect(getMiddle(LEH, 0).snowfall).toBeGreaterThan(0);
    expect(getMiddle(LEH, 0).snowfall).toBeLessThan(0.3);
    expect(getMiddle(LA_PAZ, 6).snowfall).toBe(0);
  });
});

describe("getTundraYear", () => {
  // From the climate grid, like in climate.test.js.
  const UTQIAGVIK = [
    [-22, -21, -20, -14, -4, 3, 6, 5, 2, -3, -12, -21],
    { latitude: 71.29, longitude: -156.79, isSea: true },
  ];
  const NUUK = [
    [-11, -11, -9, -3, 2, 7, 9, 9, 5, 0, -6, -9],
    { latitude: 64.18, longitude: -51.72, isSea: true },
  ];
  const CASEY = [
    [-1, -3, -7, -11, -13, -14, -14, -14, -13, -10, -5, -1],
    { latitude: -66.28, longitude: 110.53, isSea: true },
  ];
  const VOSTOK = [
    [-33, -43, -54, -60, -60, -61, -62, -61, -60, -52, -40, -32],
    { latitude: -78.46, longitude: 106.84, isSea: false },
  ];
  const getMiddle = (place, month) => getTundraYear(...place, month, 0.5);

  it("closes the sea of Utqiagvik from winter to June, and opens it in July", () => {
    expect(getMiddle(UTQIAGVIK, 0).frost).toBe(1);
    expect(getMiddle(UTQIAGVIK, 4).frost).toBe(1);
    expect(getMiddle(UTQIAGVIK, 5).frost).toBeGreaterThan(0.3);
    expect(getMiddle(UTQIAGVIK, 7).frost).toBe(0);
  });

  it("keeps the harbour of Nuuk open all winter", () => {
    for (let month = 0; month < 12; month++) {
      expect(getMiddle(NUUK, month).frost).toBe(0);
    }
  });

  it("brings ice to the east of Greenland, which is not colder than Nuuk", () => {
    const tasiilaq = { latitude: 65.61, longitude: -37.64, isSea: true };
    expect(getTundraYear(NUUK[0], tasiilaq, 1, 0.5).frost).toBeGreaterThan(0.5);
    expect(getTundraYear(NUUK[0], tasiilaq, 7, 0.5).frost).toBe(0);
  });

  it("is white in winter, green in July and red in September in the north", () => {
    expect(getMiddle(NUUK, 0).snowfall).toBe(1);
    expect(getMiddle(NUUK, 6)).toMatchObject({ snowfall: 0, at: 1 });
    expect(getMiddle(NUUK, 8).at).toBeGreaterThan(1.8);
  });

  it("opens the coast of Antarctica in January, and leaves some snow there", () => {
    expect(getMiddle(CASEY, 0).frost).toBeLessThan(0.2);
    expect(getMiddle(CASEY, 0).snowfall).toBeGreaterThan(0.4);
    expect(getMiddle(CASEY, 0).snowfall).toBeLessThan(0.7);
    expect(getMiddle(CASEY, 6).frost).toBe(1);
  });

  it("never opens the ice in the middle of Antarctica", () => {
    for (let month = 0; month < 12; month++) {
      expect(getMiddle(VOSTOK, month).frost).toBe(1);
      expect(getMiddle(VOSTOK, month).snowfall).toBeGreaterThan(1);
    }
  });
});
