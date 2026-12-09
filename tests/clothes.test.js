// The clothes of the walkers: which kind a scene and the weather give, and what a person wears.

import { afterEach, describe, expect, it } from "vitest";
import { getClothesKind, getOutfit } from "../src/background/life/clothes.js";
import { weather } from "../src/background/weather/weather.js";

// The first person (a man with trunks for the beach) and the last (an older woman with a skirt).
const MAN = { trousers: "#3a3a42", skirt: null };
const OLDER_WOMAN = { trousers: "#3a3036", skirt: "#4a4a5e" };

afterEach(() => {
  weather.kind = "clear";
});

describe("getClothesKind", () => {
  it("follows the season, with the beach in the summer scene and the mild winter in its park", () => {
    expect(getClothesKind("spring", "spring")).toBe("spring");
    expect(getClothesKind("autumn", "autumn")).toBe("autumn");
    expect(getClothesKind("summer", "summer")).toBe("beach");
    expect(getClothesKind("summer", "summerLake")).toBe("summer");
    expect(getClothesKind("winter", "winter")).toBe("winter");
    expect(getClothesKind("winter", "mildWinter")).toBe("mildWinter");
  });

  it("gives raincoats in the rain, but winter clothes in winter and in snow", () => {
    weather.kind = "rain";
    expect(getClothesKind("summer", "summer")).toBe("rain");
    expect(getClothesKind("winter", "winter")).toBe("winter");
    weather.kind = "snow";
    expect(getClothesKind("spring", "spring")).toBe("winter");
  });
});

describe("getOutfit", () => {
  it("gives swim trunks, a bare top and bare feet on the beach", () => {
    const { shape } = getOutfit(0, MAN, "beach");
    expect(shape.isBareTop).toBe(true);
    expect(shape.isBarefoot).toBe(true);
    expect(shape.legShare).toBeGreaterThan(0);
    expect(shape.legShare).toBeLessThan(0.3);
  });

  it("gives the older couple their summer clothes and a sun hat on the beach", () => {
    const { colors, shape } = getOutfit(7, OLDER_WOMAN, "beach");
    expect(shape.isBarefoot).toBe(false);
    expect(shape.hat).toBe("sun");
    expect(colors.skirt).toBe(colors.top);
  });

  it("gives a coat that reaches below the hips, a knit hat, a scarf and mittens in winter", () => {
    const { colors, shape } = getOutfit(0, MAN, "winter");
    expect(shape.belowHips).toBeGreaterThan(getOutfit(0, MAN, "autumn").shape.belowHips);
    expect(shape.hat).toBe("knit");
    expect(shape.hasScarf).toBe(true);
    expect(shape.hasMittens).toBe(true);
    expect(colors.legs).toBe(MAN.trousers);
  });

  it("keeps the skirt over tights outside summer", () => {
    const { colors, shape } = getOutfit(7, OLDER_WOMAN, "autumn");
    expect(colors.skirt).toBe(OLDER_WOMAN.skirt);
    expect(shape.legShare).toBe(1);
  });
});
