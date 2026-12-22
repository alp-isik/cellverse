// Who is who among the puppets: the painted person, the colors of the clothes, and what somebody wears or carries. In code
// colors one painted person can be many people. hat, scarf, rucksack and bag: true as it is painted, or a color that it is dyed with.

import { mix, scale, toRgb } from "../engine/math.js";

// The numbers of the materials, in the order of tools/painted/make-puppets.py.
const MATERIALS = ["face", "hair", "top", "bottom", "accent", "shoes", "arm", "leg"];

// who: the painted person. isBarefoot: on the sand. cold: what changes when it is cold, then the clothes cover arms and legs.
export const LOOKS = {
  couple: {
    man: {
      who: "man",
      face: "#d99a6c",
      hair: "#5a3a22",
      top: "#ece6dc",
      bottom: "#b48a48",
      shoes: "#7a5a3a",
      rucksack: [0.5, 0.5, 0.34],
      cold: { top: "#33425e", bottom: "#6e664e", shoes: "#5a3a26" },
    },
    woman: {
      who: "woman",
      face: "#e6ad84",
      hair: "#5e3822",
      top: "#f0ebe6",
      bottom: "#f2edea",
      shoes: "#a8764c",
      hat: true,
      cold: { top: "#b0582a", bottom: "#4a3a34", leg: "#39414f", shoes: "#5a3a26", hat: null },
    },
  },
  family: {
    dad: {
      who: "dad",
      face: "#e2a47a",
      hair: "#3f2c20",
      top: "#4f7f96",
      bottom: "#56565e",
      shoes: "#4a382c",
      cold: { top: "#4a5a44", bottom: "#46464e" },
    },
    girl: {
      who: "girl",
      face: "#ecb48c",
      hair: "#6a4426",
      top: "#f2c84e",
      bottom: "#f0bc42",
      shoes: "#c8683e",
      cold: { top: "#b8405a", bottom: "#4a4a6a", leg: "#4a4a6a" },
    },
    boy: {
      who: "boy",
      face: "#ecb48c",
      hair: "#8a5c30",
      top: "#d85a42",
      bottom: "#3f5a80",
      shoes: "#d0ccc4",
      cold: { top: "#3a7a8a", bottom: "#4a4c58" },
    },
  },
  dog: {
    owner: {
      who: "dad",
      face: "#c98e66",
      hair: "#6a4a30",
      top: "#dfe4e2",
      bottom: "#8f8468",
      shoes: "#6a5038",
      cold: { top: "#8a4a3a", bottom: "#4e5a70" },
    },
  },
  older: {
    man: {
      who: "olderMan",
      face: "#dda07c",
      hair: "#d2cec6",
      top: "#5f6f52",
      bottom: "#8a7a5e",
      accent: "#7d6f58",
      shoes: "#4e3626",
      cold: { top: "#4a4e40", bottom: "#5e543e" },
    },
    woman: {
      who: "olderWoman",
      face: "#e0a884",
      hair: "#c8c2be",
      top: "#a07a98",
      bottom: "#50587a",
      shoes: "#4a3a3a",
      bag: [0.78, 0.7, 0.6],
      cold: { top: "#7a3a4e", bottom: "#40465e", leg: "#544a50" },
    },
  },
  harbour: {
    sailor: {
      who: "olderMan",
      face: "#d0906a",
      hair: "#d8d6d0",
      top: "#8496a8",
      bottom: "#5a564e",
      accent: "#26324a",
      shoes: "#3e2e24",
      cold: { top: "#2c3a54", bottom: "#4e4a44" },
    },
    docker: {
      who: "dad",
      face: "#cc8e68",
      hair: "#4a3424",
      top: "#c0b49a",
      bottom: "#5f5c3c",
      shoes: "#3e2c22",
      cold: { top: "#6a5a34", bottom: "#46442e", woolHat: [0.36, 0.42, 0.5] },
    },
    woman: {
      who: "woman",
      face: "#e2a880",
      hair: "#3a261c",
      top: "#d8e0e4",
      bottom: "#c0563e",
      shoes: "#8a5a3c",
      cold: {
        top: "#2f3f5c",
        bottom: "#2f3f5c",
        leg: "#3f5870",
        shoes: "#5a3826",
        woolScarf: true,
      },
    },
    angler: {
      who: "man",
      face: "#d2966e",
      hair: "#7a5434",
      top: "#7c8a5a",
      bottom: "#5c5648",
      leg: "#5c5648",
      shoes: "#4a3a2c",
      cold: { top: "#8a5a2c", bottom: "#4a4a44", woolHat: [0.7, 0.62, 0.42] },
    },
  },
  steppe: {
    rider: {
      who: "man",
      face: "#c98c62",
      hair: "#2c1f18",
      top: "#5a6470",
      bottom: "#3f5a80",
      leg: "#3f5a80",
      shoes: "#5a3622",
      hat: [0.42, 0.34, 0.26],
      cold: { top: "#4a5058", bottom: "#3a4a66" },
    },
  },
  // People of a village in the hills or on the steppe.
  village: {
    shepherd: {
      who: "olderMan",
      face: "#c98a62",
      hair: "#9a948c",
      top: "#4a5a3c",
      bottom: "#7a6244",
      accent: "#6e5a40",
      shoes: "#4a4640",
      stick: true,
      cold: { top: "#3e4a36", bottom: "#5e4a34" },
    },
    woman: {
      who: "olderWoman",
      face: "#d0946c",
      hair: "#5a4a40",
      top: "#8a6272",
      bottom: "#4a444c",
      shoes: "#8a4a34",
      leg: "#4a444c",
      scarf: [0.78, 0.2, 0.22],
      cold: { top: "#6e4e5e", bottom: "#3e3a42" },
    },
    man: {
      who: "dad",
      face: "#c98a62",
      hair: "#2e241e",
      top: "#8a4a3a",
      bottom: "#4e5a70",
      shoes: "#3e3028",
      cold: { top: "#4a4238", bottom: "#42465a" },
    },
    friend: {
      who: "man",
      face: "#c08058",
      hair: "#a8a29a",
      top: "#8fb0c8",
      bottom: "#6a5e4c",
      leg: "#6a5e4c",
      shoes: "#4a382c",
      cold: { top: "#54606e", bottom: "#4e4a44" },
    },
    boy: {
      who: "boy",
      face: "#d0966c",
      hair: "#2c2018",
      top: "#4a8a5a",
      bottom: "#6a5a48",
      shoes: "#8a4a34",
      cold: { top: "#c8642a", bottom: "#4a5468" },
    },
    girl: {
      who: "girl",
      face: "#d49a70",
      hair: "#2e2018",
      top: "#c03a30",
      bottom: "#3c5c8c",
      shoes: "#d0c8c0",
      leg: "#3c5c8c",
      cold: { top: "#b5302c", bottom: "#3c5c8c" },
    },
  },
};

// Other clothes for another day: [top, bottom] for each painted person.
const CLOTHES = {
  man: [
    ["#5f86a8", "#4e4a44"],
    ["#c8643c", "#8a8272"],
    ["#5c8a6a", "#c0ae88"],
  ],
  woman: [
    ["#e0b43c", "#3f5a86"],
    ["#c85a5a", "#e8dfd0"],
    ["#4f8a8a", "#d8c8a8"],
  ],
  dad: [
    ["#b8553c", "#4a4238"],
    ["#6a8a52", "#3f4a5e"],
    ["#c8b48a", "#5e5244"],
  ],
  girl: [
    ["#e87a8a", "#5a7ab8"],
    ["#a8cce0", "#8a62a8"],
    ["#f2f0e8", "#3f8a72"],
  ],
  boy: [
    ["#5aa0c8", "#6a5a48"],
    ["#e8c24a", "#3a3f4e"],
    ["#74aa5a", "#5a6a86"],
  ],
  olderMan: [
    ["#8a7452", "#5a5a62"],
    ["#4f5f7a", "#6a604e"],
    ["#7a4a3a", "#5e5a50"],
  ],
  olderWoman: [
    ["#c8b89a", "#8a4a58"],
    ["#5f8aa0", "#5a4a3e"],
    ["#b8744a", "#3f5a5a"],
  ],
};
const SAND_FEET = "face";
const NO_COLOR = "#806040";

// A row of colors for the graphics card: the tones of each material from dark to light, and nothing at 0.
function makeTones(worn, tones) {
  const colors = [[0, 0, 0]];
  for (const name of MATERIALS) {
    const base = toRgb(worn[name] ?? NO_COLOR);
    for (let i = 0; i < tones; i++) {
      const t = i / (tones - 1);
      // Dark tones lean to blue, light ones to yellow, like paint.
      colors.push(
        t < 0.6
          ? mix(scale(base, 0.3, 0.27, 0.36), base, (t / 0.6) ** 0.9)
          : mix(base, mix(base, [255, 247, 228], 0.55), (t - 0.6) / 0.4),
      );
    }
  }
  return colors;
}

// All looks with all their clothes. groups: the names of the ones that a view needs. Gives { bytes and width (rows of colors for
// the graphics card), worn (the colors of each row, by material), getDress }.
export function makeWardrobe(tones, groups = Object.keys(LOOKS), mostSets = Infinity) {
  const rows = new Map();
  const worn = [];
  const bytes = [];

  const add = (key, look) => {
    rows.set(key, rows.size);
    worn.push(MATERIALS.map((name) => look[name] ?? NO_COLOR));
    makeTones(look, tones).forEach((color) => bytes.push(...color.map(Math.round), 255));
  };
  const cover = (look) => ({ ...look, arm: look.top, leg: look.leg ?? look.bottom });
  const getSets = ({ who, top, bottom }) => [[top, bottom], ...CLOTHES[who]].slice(0, mostSets);
  for (const group of groups) {
    for (const [name, look] of Object.entries(LOOKS[group])) {
      // Who has a color for the legs wears long trousers or stockings also when it is warm.
      const bare = { arm: look.face, leg: look.face };
      getSets(look).forEach(([top, bottom], i) => {
        const own = { ...bare, ...look, top, bottom };
        add(`${group} ${name} ${i}`, own);
        add(`${group} ${name} ${i} barefoot`, { ...own, shoes: look[SAND_FEET] });
      });
      add(`${group} ${name} cold`, cover({ ...look, ...look.cold }));
    }
  }

  // name: like "couple woman". clothes: which of the sets. Gives { who, row, wears }.
  function getDress({ name, clothes = 0, isCold = false, isBarefoot = false }) {
    const [group, member] = name.split(" ");
    const look = LOOKS[group][member];
    const set = clothes % getSets(look).length;
    const key = isCold ? `${name} cold` : `${name} ${set}${isBarefoot ? " barefoot" : ""}`;
    return { who: look.who, row: rows.get(key), wears: isCold ? { ...look, ...look.cold } : look };
  }

  return { bytes: Uint8Array.from(bytes), width: MATERIALS.length * tones + 1, worn, getDress };
}
