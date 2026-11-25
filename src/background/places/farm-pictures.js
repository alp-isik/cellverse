// The farm buildings in the fields, drawn in our own style, one character per fine pixel (half a grid
// step), like the landmarks. Each building is seen at an angle from the left: the gable end in full
// light, the long side with the roof sloping back. The letters are roles: L lit gable wall, W long
// wall, S shade, E corner board, T trim, V verge, Q ridge, R roof, K eaves, w window, D house door,
// H barn door, C chimney, F foundation, G shutter, X Y Z silo (middle, lit, shade), O silo dome.
// FARM_STYLES gives the colors of the roles for each style (see places/farms.js for which place gets
// which style).
// Made by tools/farms/write-farms.py: change the pictures or the colors there, then run it again.
export const FARM_PICTURES = {
  "large": {
    "house": [
      ".................CC..................",
      ".................CC..................",
      ".................CC..................",
      "...VVQQQQQQQQQQQQCCQQQQQQQQQQQQQQQ...",
      "...VVRRRRRRRRRRRRCCRRRRRRRRRRRRRRR...",
      "..VLLVRRRRRRRRRRRRRRRRRRRRRRRRRRRRR..",
      "..VLLVRRRRRRRRRRRRRRRRRRRRRRRRRRRRR..",
      ".VLwwLVRRRRRRRRRRRRRRRRRRRRRRRRRRRRR.",
      ".VLLLLVRRRRRRRRRRRRRRRRRRRRRRRRRRRRR.",
      "VLLLLLLVRRRRRRRRRRRRRRRRRRRRRRRRRRRRR",
      "VLLLLLLVKKKKKKKKKKKKKKKKKKKKKKKKKKKKK",
      "LLLLLLLLSSSSSSSSSSSSSSSSSSSSSSSSSSSS.",
      "LLLLLLLLEWWWWWWWWWWWWWWWWWWWWWWWWWWS.",
      "LLTTTTLLEWTTTTWTTTTWWWWWWTTTTWTTTTWS.",
      "LLTwwTLLEGTwwTGTwwTWWWWWWTwwTGTwwTGS.",
      "LLTwwTLLEGTwwTGTwwTWTTTTWTwwTGTwwTGS.",
      "LLTwwTLLEGTwwTGTwwTWTDDTWTwwTGTwwTGS.",
      "LLTTTTLLEWTTTTWTTTTWTDDTWTTTTWTTTTWS.",
      "LLLLLLLLEWWWWWWWWWWWTDDTWWWWWWWWWWWS.",
      "LLLLLLLLEWWWWWWWWWWWTDDTWWWWWWWWWWWS.",
      "LLLLLLLLEWWWWWWWWWWWTDDTWWWWWWWWWWWS.",
      "LLLLLLLLEWWWWWWWWWWWTDDTWWWWWWWWWWWS.",
      "FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF."
    ],
    "barn": [
      ".....VVQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQ.....",
      "....VLLVRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR....",
      "....VLLVRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR....",
      "...VLLLLVRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR...",
      "...VLLLLVRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR...",
      "..VLTTTTLVRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR..",
      "..VLTHHTLVRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR..",
      ".VLLTHHTLLVRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR.",
      ".VLLTHHTLLVRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR.",
      "VLLLLLLLLLLVKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK",
      "LLLLLLLLLLLLSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS.",
      "LLLLLLLLLLLLEWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWS.",
      "LLLLLLLLLLLLEWWTTTTWWWTTTTTTTTTTTTWWWTTTTWWS.",
      "LLLLLLLLLLLLEWWTwwTWWWTHHHTTTTHHHTWWWTwwTWWS.",
      "LLLLLLLLLLLLEWWTwwTWWWTHHHTTTTHHHTWWWTwwTWWS.",
      "LLLLLLLLLLLLEWWTTTTWWWTHHTHTTHTHHTWWWTTTTWWS.",
      "LLLLLLLLLLLLEWWWWWWWWWTHHTHTTHTHHTWWWWWWWWWS.",
      "LLLLLLLLLLLLEWWWWWWWWWTHHTHTTHTHHTWWWWWWWWWS.",
      "LLLLLLLLLLLLEWWWWWWWWWTHTHHTTHHTHTWWWWWWWWWS.",
      "LLLLLLLLLLLLEWWWWWWWWWTHTHHTTHHTHTWWWWWWWWWS.",
      "LLLLLLLLLLLLEWWWWWWWWWTHTHHTTHHTHTWWWWWWWWWS.",
      "LLLLLLLLLLLLEWWWWWWWWWTTHHHTTHHHTTWWWWWWWWWS.",
      "LLLLLLLLLLLLEWWWWWWWWWTTHHHTTHHHTTWWWWWWWWWS.",
      "FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF."
    ],
    "gambrel": [
      ".....VVQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQ.....",
      "....VLLVRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR....",
      "...VLLLLVRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR...",
      "..VLLLLLLVRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR..",
      ".VLLLLLLLLVKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK.",
      ".VLLTTTTLLVRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR.",
      ".VLLTHHTLLVRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR.",
      ".VLLTHHTLLVRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR.",
      "VLLLTHHTLLLVRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR",
      "VLLLLLLLLLLVKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK",
      "LLLLLLLLLLLLSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS.",
      "LLLLLLLLLLLLEWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWS.",
      "LLLLLLLLLLLLEWWTTTTWWWTTTTTTTTTTTTWWWTTTTWWS.",
      "LLLLLLLLLLLLEWWTwwTWWWTHHHTTTTHHHTWWWTwwTWWS.",
      "LLLLLLLLLLLLEWWTwwTWWWTHHHTTTTHHHTWWWTwwTWWS.",
      "LLLLLLLLLLLLEWWTTTTWWWTHHTHTTHTHHTWWWTTTTWWS.",
      "LLLLLLLLLLLLEWWWWWWWWWTHHTHTTHTHHTWWWWWWWWWS.",
      "LLLLLLLLLLLLEWWWWWWWWWTHHTHTTHTHHTWWWWWWWWWS.",
      "LLLLLLLLLLLLEWWWWWWWWWTHTHHTTHHTHTWWWWWWWWWS.",
      "LLLLLLLLLLLLEWWWWWWWWWTHTHHTTHHTHTWWWWWWWWWS.",
      "LLLLLLLLLLLLEWWWWWWWWWTHTHHTTHHTHTWWWWWWWWWS.",
      "LLLLLLLLLLLLEWWWWWWWWWTTHHHTTHHHTTWWWWWWWWWS.",
      "LLLLLLLLLLLLEWWWWWWWWWTTHHHTTHHHTTWWWWWWWWWS.",
      "FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF."
    ],
    "silo": [
      "..OO..",
      ".OOOO.",
      "OOOOOO",
      "YXXXXZ",
      "YXXXXZ",
      "YXXXXZ",
      "YZZZZZ",
      "YXXXXZ",
      "YXXXXZ",
      "YXXXXZ",
      "YZZZZZ",
      "YXXXXZ",
      "YXXXXZ",
      "YXXXXZ",
      "YZZZZZ",
      "YXXXXZ",
      "YXXXXZ",
      "YXXXXZ",
      "YZZZZZ",
      "YXXXXZ",
      "YXXXXZ",
      "YXXXXZ",
      "YZZZZZ",
      "YXXXXZ",
      "YXXXXZ",
      "YXXXXZ",
      "YZZZZZ",
      "YXXXXZ",
      "YXXXXZ"
    ]
  },
  "medium": {
    "house": [
      "..........CC.........",
      "..........CC.........",
      "..VVQQQQQQCCQQQQQQQ..",
      "..VVRRRRRRCCRRRRRRR..",
      ".VLLVRRRRRRRRRRRRRRR.",
      "VLwwLVRRRRRRRRRRRRRRR",
      "VLLLLVKKKKKKKKKKKKKKK",
      "LLLLLLSSSSSSSSSSSSSS.",
      "LTTTTLETTTWWWWWWTTTS.",
      "LTwwTLGTwTWTTTTWTwTG.",
      "LTwwTLGTwTWTDDTWTwTG.",
      "LTTTTLETTTWTDDTWTTTS.",
      "LLLLLLEWWWWTDDTWWWWS.",
      "LLLLLLEWWWWTDDTWWWWS.",
      "FFFFFFFFFFFFFFFFFFFF."
    ],
    "barn": [
      "...VVQQQQQQQQQQQQQQQQQQQQQ...",
      "..VLLVRRRRRRRRRRRRRRRRRRRRR..",
      "..VLLVRRRRRRRRRRRRRRRRRRRRR..",
      ".VTTTTVRRRRRRRRRRRRRRRRRRRRR.",
      ".VTHHTVRRRRRRRRRRRRRRRRRRRRR.",
      "VLTHHTLVKKKKKKKKKKKKKKKKKKKKK",
      "LLTHHTLLSSSSSSSSSSSSSSSSSSSS.",
      "LLLLLLLLEWWWWWTTTTTTTTWWWWWS.",
      "LLLLLLLLEWWWWWTHHTTHHTWWWWWS.",
      "LLLLLLLLEWWWWWTHHTTHHTWWWWWS.",
      "LLLLLLLLEWWWWWTHHTTHHTWWWWWS.",
      "LLLLLLLLEWWWWWTHHTTHHTWWWWWS.",
      "LLLLLLLLEWWWWWTHHTTHHTWWWWWS.",
      "LLLLLLLLEWWWWWTHHTTHHTWWWWWS.",
      "FFFFFFFFFFFFFFFFFFFFFFFFFFFF."
    ],
    "gambrel": [
      "...VVQQQQQQQQQQQQQQQQQQQQQ...",
      "..VLLVRRRRRRRRRRRRRRRRRRRRR..",
      ".VLLLLVKKKKKKKKKKKKKKKKKKKKK.",
      ".VTTTTVRRRRRRRRRRRRRRRRRRRRR.",
      "VLTHHTLVRRRRRRRRRRRRRRRRRRRRR",
      "VLTHHTLVKKKKKKKKKKKKKKKKKKKKK",
      "LLTHHTLLSSSSSSSSSSSSSSSSSSSS.",
      "LLLLLLLLEWWWWWTTTTTTTTWWWWWS.",
      "LLLLLLLLEWWWWWTHHTTHHTWWWWWS.",
      "LLLLLLLLEWWWWWTHHTTHHTWWWWWS.",
      "LLLLLLLLEWWWWWTHHTTHHTWWWWWS.",
      "LLLLLLLLEWWWWWTHHTTHHTWWWWWS.",
      "LLLLLLLLEWWWWWTHHTTHHTWWWWWS.",
      "LLLLLLLLEWWWWWTHHTTHHTWWWWWS.",
      "FFFFFFFFFFFFFFFFFFFFFFFFFFFF."
    ],
    "silo": [
      ".OO.",
      "OOOO",
      "YXXZ",
      "YXXZ",
      "YXXZ",
      "YZZZ",
      "YXXZ",
      "YXXZ",
      "YXXZ",
      "YZZZ",
      "YXXZ",
      "YXXZ",
      "YXXZ",
      "YZZZ",
      "YXXZ",
      "YXXZ",
      "YXXZ",
      "YZZZ"
    ]
  },
  "small": {
    "house": [
      ".......CC......",
      ".VVQQQQCCQQQQQ.",
      ".VVRRRRCCRRRRR.",
      "VLLVKKKKKKKKKKK",
      "LLLLSSSSSSSSSS.",
      "LwwLEWwWWWWwWS.",
      "LLLLEWWWWWWWWS.",
      "LLLLEWWWDDWWWS.",
      "LLLLEWWWDDWWWS.",
      "FFFFFFFFFFFFFF."
    ],
    "barn": [
      "..VVQQQQQQQQQQQQQQQ..",
      ".VLLVRRRRRRRRRRRRRRR.",
      ".VLLVRRRRRRRRRRRRRRR.",
      "VLLLLVKKKKKKKKKKKKKKK",
      "LLLLLLSSSSSSSSSSSSSS.",
      "LLLLLLEWWWTTTTTTWWWS.",
      "LLLLLLEWWWTHTTHTWWWS.",
      "LLLLLLEWWWTHTTHTWWWS.",
      "LLLLLLEWWWTHTTHTWWWS.",
      "LLLLLLEWWWTHTTHTWWWS.",
      "FFFFFFFFFFFFFFFFFFFF."
    ],
    "gambrel": [
      "..VVQQQQQQQQQQQQQQQ..",
      ".VLLVKKKKKKKKKKKKKKK.",
      "VLLLLVRRRRRRRRRRRRRRR",
      "VLLLLVKKKKKKKKKKKKKKK",
      "LLLLLLSSSSSSSSSSSSSS.",
      "LLLLLLEWWWTTTTTTWWWS.",
      "LLLLLLEWWWTHTTHTWWWS.",
      "LLLLLLEWWWTHTTHTWWWS.",
      "LLLLLLEWWWTHTTHTWWWS.",
      "LLLLLLEWWWTHTTHTWWWS.",
      "FFFFFFFFFFFFFFFFFFFF."
    ],
    "silo": [
      "OOO",
      "YXZ",
      "YXZ",
      "YXZ",
      "YZZ",
      "YXZ",
      "YXZ",
      "YXZ",
      "YZZ",
      "YXZ",
      "YXZ"
    ]
  },
  "tiny": {
    "house": [
      ".VVQQQQQQQ.",
      "VLLVKKKKKKK",
      "LLLLSSSSSS.",
      "LwwLEwWWwS.",
      "LLLLEWWWWS.",
      "FFFFFFFFFF."
    ],
    "barn": [
      ".VVQQQQQQQQQQQ.",
      ".VVRRRRRRRRRRR.",
      "VLLVKKKKKKKKKKK",
      "LLLLSSSSSSSSSS.",
      "LLLLEWWWWWWWWS.",
      "LLLLEWWWHHWWWS.",
      "LLLLEWWWHHWWWS.",
      "FFFFFFFFFFFFFF."
    ],
    "gambrel": [
      ".VVQQQQQQQQQQQ.",
      "VLLVKKKKKKKKKKK",
      "VLLVKKKKKKKKKKK",
      "LLLLSSSSSSSSSS.",
      "LLLLEWWWWWWWWS.",
      "LLLLEWWWHHWWWS.",
      "LLLLEWWWHHWWWS.",
      "FFFFFFFFFFFFFF."
    ],
    "silo": [
      "OO",
      "YZ",
      "YZ",
      "YZ",
      "YZ",
      "YZ",
      "YZ",
      "YZ"
    ]
  }
};

export const FARM_STYLES = {
  "nordic": {
    "house": {
      "V": "#2a2626",
      "Q": "#6a6460",
      "R": "#46403e",
      "K": "#2a2626",
      "T": "#f6f2e8",
      "w": "#2e3a48",
      "D": "#4a5a6a",
      "C": "#3a3634",
      "F": "#7a766e"
    },
    "houseWalls": [
      {
        "L": "#fbf8f0",
        "W": "#e8e2d4",
        "S": "#a8a094",
        "E": "#fbf8f0"
      },
      {
        "L": "#f0d27c",
        "W": "#dcb85a",
        "S": "#9a7c38",
        "E": "#f6f2e8"
      },
      {
        "L": "#c0503a",
        "W": "#a03a28",
        "S": "#6a2418",
        "E": "#f6f2e8"
      }
    ],
    "barn": {
      "V": "#f6f2e8",
      "Q": "#6a6460",
      "R": "#46403e",
      "K": "#2a2626",
      "L": "#b8452f",
      "W": "#9a3424",
      "S": "#6a2218",
      "E": "#f6f2e8",
      "T": "#f6f2e8",
      "w": "#2e3a48",
      "H": "#5a2418",
      "F": "#7a766e"
    },
    "barnKind": "barn",
    "silo": null,
    "hasShutters": false
  },
  "western": {
    "house": {
      "V": "#34383e",
      "Q": "#7a8290",
      "R": "#565e6a",
      "K": "#34383e",
      "T": "#f6f2e8",
      "w": "#2e3640",
      "D": "#3a4a3a",
      "C": "#8a5a48",
      "F": "#6e6a64",
      "G": "#5a7a6a"
    },
    "houseWalls": [
      {
        "L": "#eee2c8",
        "W": "#d8c8a8",
        "S": "#9e8e72",
        "E": "#eee2c8"
      },
      {
        "L": "#c8c4ba",
        "W": "#aeaaa0",
        "S": "#74706a",
        "E": "#c8c4ba"
      },
      {
        "L": "#c06a50",
        "W": "#a4563e",
        "S": "#6a3424",
        "E": "#c06a50"
      }
    ],
    "barn": {
      "V": "#34383e",
      "Q": "#7a8290",
      "R": "#565e6a",
      "K": "#34383e",
      "L": "#8a6a4c",
      "W": "#6e5238",
      "S": "#46321f",
      "E": "#8a6a4c",
      "T": "#a88a66",
      "w": "#2e3640",
      "H": "#3a2a1e",
      "F": "#6e6a64"
    },
    "barnKind": "barn",
    "silo": null,
    "hasShutters": true
  },
  "southern": {
    "house": {
      "V": "#7e3420",
      "Q": "#d47a4e",
      "R": "#b85a34",
      "K": "#7e3420",
      "T": "#f4efe4",
      "w": "#3a3430",
      "D": "#5a3a24",
      "C": "#c8a87a",
      "F": "#9a8a70",
      "G": "#4e7a4a"
    },
    "houseWalls": [
      {
        "L": "#f4dca8",
        "W": "#e2c286",
        "S": "#a8885a",
        "E": "#f4dca8"
      },
      {
        "L": "#fbf6ec",
        "W": "#ece4d4",
        "S": "#b0a690",
        "E": "#fbf6ec"
      },
      {
        "L": "#f2c4a8",
        "W": "#e0a888",
        "S": "#a8765a",
        "E": "#f2c4a8"
      }
    ],
    "barn": {
      "V": "#7e3420",
      "Q": "#d47a4e",
      "R": "#b85a34",
      "K": "#7e3420",
      "L": "#e0d0ac",
      "W": "#c8b48a",
      "S": "#8a7856",
      "E": "#e0d0ac",
      "T": "#e8dcc0",
      "w": "#3a3430",
      "H": "#4a3626",
      "F": "#9a8a70"
    },
    "barnKind": "barn",
    "silo": null,
    "hasShutters": true
  },
  "eastern": {
    "house": {
      "V": "#f6f2e8",
      "Q": "#c4c8cc",
      "R": "#969aa0",
      "K": "#5c6064",
      "T": "#f6f2e8",
      "w": "#2e3a48",
      "D": "#5a4430",
      "C": "#8a5a48",
      "F": "#7a766e"
    },
    "houseWalls": [
      {
        "L": "#8fb0c8",
        "W": "#7096b0",
        "S": "#4a6a82",
        "E": "#f6f2e8"
      },
      {
        "L": "#a4c08e",
        "W": "#86a670",
        "S": "#5a7448",
        "E": "#f6f2e8"
      },
      {
        "L": "#e8c470",
        "W": "#d0a850",
        "S": "#8e7032",
        "E": "#f6f2e8"
      }
    ],
    "barn": {
      "V": "#5c6064",
      "Q": "#c4c8cc",
      "R": "#969aa0",
      "K": "#5c6064",
      "L": "#a8988a",
      "W": "#8a7a68",
      "S": "#5a4c3e",
      "E": "#a8988a",
      "T": "#b8ab9c",
      "w": "#2e3a48",
      "H": "#4a3c2e",
      "F": "#7a766e"
    },
    "barnKind": "barn",
    "silo": null,
    "hasShutters": false
  },
  "american": {
    "house": {
      "V": "#2a2626",
      "Q": "#6a6460",
      "R": "#46403e",
      "K": "#2a2626",
      "T": "#f6f2e8",
      "w": "#2e3640",
      "D": "#8a2a22",
      "C": "#8a4a3a",
      "F": "#7a7672",
      "G": "#2a2e34"
    },
    "houseWalls": [
      {
        "L": "#fbf8f2",
        "W": "#ece8e0",
        "S": "#aeaaa2",
        "E": "#fbf8f2"
      },
      {
        "L": "#e8ecef",
        "W": "#cfd6dc",
        "S": "#8e989f",
        "E": "#f6f2e8"
      }
    ],
    "barn": {
      "V": "#f6f2e8",
      "Q": "#6a6460",
      "R": "#46403e",
      "K": "#2a2626",
      "L": "#c0472f",
      "W": "#a03222",
      "S": "#6a2018",
      "E": "#f6f2e8",
      "T": "#f6f2e8",
      "w": "#2e3640",
      "H": "#5a1e16",
      "F": "#7a7672"
    },
    "barnKind": "gambrel",
    "silo": {
      "X": "#b8bcc0",
      "Y": "#dce0e4",
      "Z": "#7e8288",
      "O": "#9a9ea4"
    },
    "hasShutters": true
  },
  "eastAsian": {
    "house": {
      "V": "#2a323c",
      "Q": "#6a7684",
      "R": "#4a5664",
      "K": "#2a323c",
      "T": "#4a3a2e",
      "w": "#d8ccb0",
      "D": "#4a3a2e",
      "C": "#6a5a4e",
      "F": "#6e6a64"
    },
    "houseWalls": [
      {
        "L": "#f2ece0",
        "W": "#e4dccc",
        "S": "#a49a88",
        "E": "#4a3a2e"
      }
    ],
    "barn": {
      "V": "#2a323c",
      "Q": "#6a7684",
      "R": "#4a5664",
      "K": "#2a323c",
      "L": "#7a6450",
      "W": "#5e4a36",
      "S": "#3a2c1e",
      "E": "#4a3a2e",
      "T": "#8a7460",
      "w": "#d8ccb0",
      "H": "#36281c",
      "F": "#6e6a64"
    },
    "barnKind": "barn",
    "silo": null,
    "hasShutters": false
  },
  "general": {
    "house": {
      "V": "#5e3022",
      "Q": "#c07a5c",
      "R": "#9c5a40",
      "K": "#5e3022",
      "T": "#f6f2e8",
      "w": "#2e3640",
      "D": "#5a3a2a",
      "C": "#8a5a48",
      "F": "#7a766e"
    },
    "houseWalls": [
      {
        "L": "#f0e4cc",
        "W": "#dccca8",
        "S": "#a08e6c",
        "E": "#f0e4cc"
      },
      {
        "L": "#f6f0e4",
        "W": "#e4dccc",
        "S": "#a8a090",
        "E": "#f6f0e4"
      }
    ],
    "barn": {
      "V": "#5e3022",
      "Q": "#c07a5c",
      "R": "#9c5a40",
      "K": "#5e3022",
      "L": "#9a8a76",
      "W": "#7e6e5c",
      "S": "#54483a",
      "E": "#9a8a76",
      "T": "#b0a290",
      "w": "#2e3640",
      "H": "#3e3226",
      "F": "#7a766e"
    },
    "barnKind": "barn",
    "silo": null,
    "hasShutters": false
  }
};
