// The skyline of a big city: buildings along the far shore, in front of the far forest, with windows
// that light up at night, and street lights along the shore. A few famous cities also get their
// landmark. It shows while the page shows a big city: the start place, the visitor's own place or a
// searched city (see showSkylineForCity).
// The buildings stand at places in the world (worldOffsetX), so the skyline goes on through the joins
// like the mountains. pseudoRandom gives each building its own width, height and roof.

import { FINE_PIXEL, HORIZON_Y, WIDTH, ctx, setSceneVariant, toFinePixel, worldOffsetX } from "./canvas.js";
import { mixColors } from "./colors.js";
import { pseudoRandom } from "./math.js";
import { drawColorPicture } from "./shapes.js";

// A place with at least this many people counts as a big city, with a skyline.
const BIG_CITY_POPULATION = 100000;

let isSkylineShown = false;
// The landmark of the city, a key of LANDMARKS, or null.
let shownLandmark = null;

// True when the skyline shows this city's landmark (a key of LANDMARKS, like "Sydney").
export function isLandmarkShown(cityName) {
  if (shownLandmark === cityName) {
    return true;
  }
  return false;
}

// True for a big city. city is an answer of findCity (see core/geocoding.js), or null for a place that
// is not known. The answer has no population for some places. Then the place counts as small.
export function isBigCity(city) {
  if (city === null || city.population === undefined) {
    return false;
  }
  if (city.population >= BIG_CITY_POPULATION) {
    return true;
  }
  return false;
}

// The one rule for every place: the start place, the visitor's own place and a searched city.
// A big city gets the skyline, and its landmark if it has one.
export function showSkylineForCity(city) {
  if (isBigCity(city)) {
    setSkylineShown(true, city.name);
  } else {
    setSkylineShown(false);
  }
}

// Turns the skyline on or off. cityName picks a landmark, if the city has one. The cached land must be
// drawn again, so the cache gets a new variant.
export function setSkylineShown(isShown, cityName = "") {
  isSkylineShown = isShown;
  shownLandmark = null;
  if (isShown && Object.hasOwn(LANDMARKS, cityName)) {
    shownLandmark = cityName;
  }
  if (isShown) {
    setSceneVariant("city " + shownLandmark);
  } else {
    setSceneVariant("");
  }
}

// The landmarks, drawn in our own style, one character per fine pixel (half a grid step), so they get
// more detail than the buildings. Each landmark has its own colors, and "." is empty. The light comes
// from the left, like in the rest of the scene. They stand right of the lake, on the far shore, and
// rise well above the other buildings, so each one is easy to know.
const LANDMARKS = {
  // The Eiffel Tower: a bronze lattice, lit on the left, with 2 platforms and an arch between the
  // legs. e the dark iron, f the lit side, g the shaded side.
  Paris: {
    colors: {
      e: "#4a3628",
      f: "#a87e5a",
      g: "#7a5a40",
    },
    rows: [
      "................ee................",
      "................ee................",
      "................ee................",
      "................ee................",
      "................ee................",
      "................ee................",
      "................ee................",
      "................ee................",
      "................ee................",
      "...............efge...............",
      "...............efge...............",
      "...............efge...............",
      "...............eeee...............",
      "...............efge...............",
      "..............effgge..............",
      "..............eefgee..............",
      "..............efeege..............",
      "..............eefgee..............",
      "..............effgge..............",
      ".............efefgege.............",
      ".............effeegge.............",
      ".............efefgege.............",
      "...........ffffffgggggg...........",
      "...........eeeeeeeeeeee...........",
      "............efffeeggge............",
      "............eefefgegee............",
      "............efeffggege............",
      "...........efefefgegege...........",
      "...........eefffeegggee...........",
      "...........efefefgegege...........",
      "..........efffeffggeggge..........",
      "..........eefefefgegegee..........",
      "..........efefffeegggege..........",
      ".........efefefefgegegege.........",
      ".......ffffffffffgggggggggg.......",
      ".......eeeeeeeeeeeeeeeeeeee.......",
      "........efffefffeegggeggge........",
      "........eefefefefgegegegee........",
      "........efefffe....egggege........",
      ".......efefee........eegege.......",
      ".......eeffe..........eggee.......",
      "......eefee............eegee......",
      "......efffe............eggge......",
      ".....efefe..............egege.....",
      "....efffee..............eeggge....",
      "....eefefe..............egegee....",
      "...effeffe..............eggegge...",
      "..eefefefe..............egegegee..",
    ],
  },
  // The Opera House: cream shells with a dark open face under each tip, on a sandstone podium with
  // broad steps on the left. w the shells, g their shade, p the rim of the open face, k the open
  // face and the windows, c the podium, l its lit terrace, h its steps and shade.
  Sydney: {
    colors: {
      w: "#f8f2e0",
      g: "#c6c2b4",
      p: "#a89c84",
      k: "#4c3c32",
      c: "#dcb88a",
      l: "#eed6ae",
      h: "#ac8862",
    },
    rows: [
      "..........................pwww..................................",
      "..........................pkwwwwggg.............................",
      "..........................pkwwwwgggg............................",
      "..........................pkwwwwggggg...........................",
      "..................pwww..g.pkwwwwwggggg..........................",
      "..................pwwwwgggpkwwwwwwggggg.........................",
      "..................pwwwggggpkwwwwwwwggggg........................",
      "..................pwwwwggpkkwwwwwwwwggggg.....wwwkw.............",
      "..................pwwwwwgpkkwwwwwwwwwgggg...wwwwwkp.............",
      "...........pwwwgg.pwwwwwwpkkwwwwwwwwwwggggwwwwwwwkp.............",
      "...........pwwwggpkwwwwwwpkkwwwwwwwwwwggggwwwwwwwkp.............",
      "...........pwwwggpkwwwwwppkkwwwwwwwwwwwgggwwwwwwwkp.............",
      "...........pwwwwgpkwwwwwpkkkwwwwwwwwwwwggggwwwwwwkkp...wwwkw....",
      "..........pkwwwwpkkwwwwwpkkkwwwwwwwwwwwggggwwwwwwkkp.wwwwwkp....",
      "..........pkwwwwpkkwwwwpkkkkwwwwwwwwwwwwgggwwwwwwkkpwwwwwwkp....",
      ".........ppkwwwpkkkwwwwpkkkkwwwwwwwwwwwwgggwwwwwwkkwwwwwwwkp....",
      "........ppkkwwwpkkkwwwpkkkkkwwwwwwwwwwwwgggwwwwwwkwwwwwwwwkkp...",
      "........pkkkwwpkkkkwwwpkkkkkwwwwwwwwwwwwgggwwwwwwkwwwwwwwwkkpp..",
      ".......pkkkkwppkkkkwwpkkkkkkwwwwwwwwwwwwgggwwwwwwkwwwwwwwwkkkp..",
      "......pkkkkwwpkkkkkwwpkkkkkkwwwwwwwwwwwwwggwwwwwkkwwwwwwwwkkkkp.",
      "...lllllllllllllllllllllllllllllllllllllllllllllllllllllllllllkp",
      "...lllllllllllllllllllllllllllllllllllllllllllllllllllllllllll..",
      "hhhhhhhhhhhhhhhccccccccccccccccccccccccccccccccccccccccccccccccc",
      "cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc",
      "hhhhhhhhhhhhhhhccckkkckkkckkkckkkckkkckkkckkkckkkckkkckkkckkkccc",
      "cccccccccccccccccckkkckkkckkkckkkckkkckkkckkkckkkckkkckkkckkkccc",
      "hhhhhhhhhhhhhhhccccccccccccccccccccccccccccccccccccccccccccccccc",
      "hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh",
    ],
  },
  // The Opera House: a white marble roof that slopes down into the water, a glass front and the
  // tall stage tower. w the marble, p its shade, b the glass, q a reflection in the glass, v the
  // metal stage tower, g the frames and panel lines.
  Oslo: {
    colors: {
      w: "#f6f6f0",
      p: "#c4c8ce",
      b: "#4c6c8a",
      q: "#86aac6",
      v: "#d4d8dc",
      g: "#a4aab2",
    },
    rows: [
      "..................................wvvvvvvvvvvvvvvvv.........",
      "..................................wvvgvvgvvgvvgvvgv.........",
      "..................................wvvgvvgvvgvvgvvgv.........",
      "..................................wvvgvvgvvgvvgvvgv.........",
      "..................................wvvgvvgvvgvvgvvgv.........",
      "..................................wvvgvvgvvgvvgvvgv.........",
      "..................................wvvgvvgvvgvvgvvgv.........",
      "..........................wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwp",
      ".......................wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwp",
      ".....................wwwwwpppppppppppppppppppppppppppppppppp",
      "..................wwwwwwwwwbgbbbgbbbgbbqgbbbgbbbgbbqgbbbgbbp",
      "................wwwwwwwwwwwbgbbbgbbbgbqbgbbbgbbbgbqbgbbbgbbp",
      ".............wwwwwwwwwwwwwwbgbbbgbbbgqbbgbbbgbbbgqbbgbbbgbbp",
      "..........wwwwwwwwwwwwwwwwwbgbbbgbbbqbbbgbbbgbbbqbbbgbbbgbbp",
      "........wwwwwwwwwwwwwwwwwwwbgbbbgbbqgbbbgbbbgbbqgbbbgbbbgbbp",
      ".....wwpwwwwpwwwwpwwwwpwwwwpgbbbgbqbgbbbgbbbgbqbgbbbgbbbgbbp",
      "...wwppwwwppwwwppwwwppwwwppbgbbbgbbbgbbbgbbbgbbbgbbbgbbbgbbp",
      "wwwwpwwwwpwwwwpwwwwpwwwwpwwbgbbbgbbbgbbbgbbbgbbbgbbbgbbbgbbp",
    ],
  },
  // The Blue Mosque: a big dome over half domes and corner domes, and 4 minarets. c the stone, l
  // its lit side, h its shade, k the windows, u the lit side of the domes, m the domes, n their
  // shade and the minaret caps, a the gold tips.
  Istanbul: {
    colors: {
      c: "#ddd4c2",
      l: "#eee8da",
      h: "#b2a894",
      k: "#564c44",
      u: "#aab6c8",
      m: "#8494aa",
      n: "#62708a",
      a: "#d8b04a",
    },
    rows: [
      "..a...........................................a...",
      "..nn.....................a....................nn..",
      "..nn..................ummmmmm.................nn..",
      "..nn................uuummmmmmnn...............nn..",
      "..lh...............uuuummmmmmnnn..............lh..",
      "..lh.....a........uuuuummmmmmnnnn......a......lh..",
      "..lh.....nn......uuuuuummmmmmnnnnn.....nn.....lh..",
      "..lh.....nn......uuuuuummmmmmnnnnn.....nn.....lh..",
      "..lh.....nn.....uauuuuummmmmmnnnann....nn.....lh..",
      ".cccc....lh.....mmmuuuummmmmmnnmmmn....lh....cccc.",
      "..lh.....lh...uummmmnuummmmmmuummmmn...lh.....lh..",
      "..lh.....lha..uummmmnccccccccuummmmn..alh.....lh..",
      "..lh.....lhmmuuummmmnnkckckcuuummmmnnumlh.....lh..",
      "..lh.....lhmmnuummmmnnccccccuuummmmnuumlh.....lh..",
      "..lh....ccccmnnummmmnnnccccuuuummmmuuucccc....lh..",
      ".cccc...ulhmmnnummmmnnnccccuuuummmmuuumlhn...cccc.",
      "..lh....clhccccummmmnnnccccuuuummmmcccclhc....lh..",
      "..lh....llhcccccccccccccccccccccccccccclhh....lh..",
      "..lh....llhcccccccccccccccccccccccccccclhh....lh..",
      "..lh....llhcccccccccccccccccccccccccccclhh....lh..",
      "..lh....cccccckcckcckcckcckcckcckcckcccccc....lh..",
      "..lh....llhkcckcckcckcckcckcckcckcckccklhh....lh..",
      "..lh....llhcccccccccccccccccccccccccccclhh....lh..",
      "..lh....llhcccccccccccccccccccccccccccclhh....lh..",
      "..lh....llhkcckcckcckcckcckcckcckcckccklhh....lh..",
      "..lh....llhkcckcckcckcckcckcckcckcckccklhh....lh..",
      "..lh....llhcccccccccccccccccccccccccccclhh....lh..",
      "..lh....llhcccccccccccccccccccccccccccclhh....lh..",
    ],
  },
  // Big Ben with its clock, and the Houses of Parliament with Victoria Tower on the right. c the
  // stone, l its lit side, h its shade, k the windows and the clock hands, w the clock face, r the
  // slate roofs, a the gold tips.
  London: {
    colors: {
      c: "#d2bc8e",
      l: "#ead8ae",
      h: "#a08a62",
      k: "#4a3e30",
      w: "#f2ecd8",
      r: "#4e5868",
      a: "#d8b04a",
    },
    rows: [
      ".......raa....................................",
      ".......rrr....................................",
      "......rrrrr...................................",
      "......rrrrrr..................................",
      ".....rrrrrrrr.................................",
      "...a.rrrrrrrr.a...............................",
      "....rrrrrrrrrr................................",
      "....ckcckcckcc................................",
      "....cccccccccc................................",
      "...lccccccccchh...............................",
      "...lccckkkkcchh...............................",
      "...lcckwwwwkchh...............................",
      "...lckwwkwwwkhh......................c...c...c",
      "...lkwwwkwwwwkh......................c...c...c",
      "...lkwwwkkkwwkh......................c...c...c",
      "...lkwwwwwwwwkh......................c...c...c",
      "...lkwwwwwwwwkh......................lcccccchh",
      "...lckwwwwwwkhh......................lcccccchh",
      "...lcckwwwwkchh..............c.......lcccccchh",
      "...lccckkkkcchh..............rr......lcckckchh",
      "....llcccccchh...............rr......lcckckchh",
      "....llcccccchh...............rr......lcccccchh",
      "....llckcckchh...............cc......lcccccchh",
      "....llckcckchh...............cc......lcckckchh",
      "....llcccccchh...............cc......lcckckchh",
      "....llckcckchh...............cc......lcccccchh",
      "....llckcckchh...............cc......lcccccchh",
      "....llcccccchh...............cc......lcckckchh",
      "....llckcckchh.c..c..c..c..c.cc..c..clcckckchh",
      "....llckcckchh.c..c..c..c..c.cc..c..clcccccchh",
      "....llcccccchhrrrrrrrrrrrrrrrrrrrrrrrlcccccchh",
      "....llckcckchhrrrrrrrrrrrrrrrrrrrrrrrlcckckchh",
      "....llckcckchhccccccccccccccccccccccclcckckchh",
      "....llcccccchhccccccccccccccccccccccclcccccchh",
      "....llckcckchhcckcckcckcckcckcckcckcclcccccchh",
      "....llckcckchhcckcckcckcckcckcckcckcclcckckchh",
      "....llcccccchhccccccccccccccccccccccclcckckchh",
      "....llckcckchhccccccccccccccccccccccclcccccchh",
      "....llckcckchhcckcckcckcckcckcckcckcclcccccchh",
      "....llcccccchhcckcckcckcckcckcckcckcclcckckchh",
      "....llckcckchhccccccccccccccccccccccclcckckchh",
      "....llckcckchhccccccccccccccccccccccclcccccchh",
      "....llcccccchhcckcckcckcckcckcckcckcclcccccchh",
      "....llckcckchhcckcckcckcckcckcckcckcclcckckchh",
      "....llckcckchhccccccccccccccccccccccclcckckchh",
      "....llcccccchhccccccccccccccccccccccclcccccchh",
      "....llcccccchhccccccccccccccccccccccclcccccchh",
      "....llcccccchhhhhhhhhhhhhhhhhhhhhhhhhlcccccchh",
    ],
  },
  // The Empire State Building: a stone tower with setbacks and long rows of windows. c the stone, l
  // its lit side, h its shade, b the windows on the lit side, k the windows on the shaded side.
  "New York": {
    colors: {
      c: "#d0cabb",
      l: "#ece7d8",
      h: "#9c978a",
      k: "#545868",
      b: "#7e94ae",
    },
    rows: [
      "..........lh..........",
      "..........lh..........",
      ".........llhh.........",
      ".........llhh.........",
      ".........llhh.........",
      "........llcchh........",
      "........llbchh........",
      "........llbchh........",
      "......llcccccchh......",
      "......llbcbckchh......",
      "......llbcbckchh......",
      "......llbcbckchh......",
      "....llcccccccccchh....",
      "....llbcbcbckckchh....",
      "....llbcbcbckckchh....",
      "....llbcbcbckckchh....",
      "....llcccccccccchh....",
      "....llbcbcbckckchh....",
      "....llbcbcbckckchh....",
      "....llbcbcbckckchh....",
      "....llcccccccccchh....",
      "....llbcbcbckckchh....",
      "....llbcbcbckckchh....",
      "....llbcbcbckckchh....",
      "....llcccccccccchh....",
      "....llbcbcbckckchh....",
      "....llbcbcbckckchh....",
      "....llbcbcbckckchh....",
      "....llcccccccccchh....",
      "....llbcbcbckckchh....",
      "....llbcbcbckckchh....",
      "....llbcbcbckckchh....",
      "....llcccccccccchh....",
      "....llbcbcbckckchh....",
      "....llbcbcbckckchh....",
      "....llbcbcbckckchh....",
      "..llcccccccccccccchh..",
      "..llbcbcbcbckckckchh..",
      "..llbcbcbcbckckckchh..",
      "..llbcbcbcbckckckchh..",
      "..llcccccccccccccchh..",
      "..llbcbcbcbckckckchh..",
      "..llbcbcbcbckckckchh..",
      "..llbcbcbcbckckckchh..",
      "llcccccccccccccccccchh",
      "llbcbcbcbcbckckckckchh",
      "llbcbcbcbcbckckckckchh",
      "llbcbcbcbcbckckckckchh",
      "llcccccccccccccccccchh",
      "llbcbcbcbcbckckckckchh",
      "llbcbcbcbcbckckckckchh",
      "llbcbcbcbcbckckckckchh",
      "llcccccccccccccccccchh",
      "llbcbcbcbcbckckckckchh",
      "llbcbcbcbcbckckckckchh",
      "llbcbcbcbcbckckckckchh",
    ],
  },
  // Tokyo Tower: a red and white lattice tower with 2 white decks. r the red, s the shaded red, w
  // the white, v the shaded white, k the deck windows.
  Tokyo: {
    colors: {
      r: "#e85234",
      s: "#b0301e",
      w: "#f4f2ec",
      v: "#c8c8c6",
      k: "#3e4250",
    },
    rows: [
      "................rs................",
      "................wv................",
      "................rs................",
      "................wv................",
      "................rs................",
      "................wv................",
      "................vv................",
      "................vv................",
      "................vv................",
      "................vv................",
      "................vv................",
      "................ss................",
      "...............ssss...............",
      ".............wwwwvvvv.............",
      ".............wkwkkvkv.............",
      ".............vvvvvvvv.............",
      "...............ssss...............",
      "...............srss...............",
      "...............srss...............",
      "..............vvwvvv..............",
      "..............vwvvvv..............",
      "..............ssrsss..............",
      "..............srrsss..............",
      "..............ssrsss..............",
      ".............srrsssss.............",
      ".............srsrssss.............",
      ".............ssrrssss.............",
      "..........wwwwwwwvvvvvvv..........",
      "..........kwkwkwkkvkvkvk..........",
      "..........wwwwwwwvvvvvvv..........",
      "..........vvvvvvvvvvvvvv..........",
      "............ssrsrsssss............",
      "...........ssrrrsssssss...........",
      "...........vwvwvwvvvvvv...........",
      "...........vwwvwwvvvvvv...........",
      "..........ssrsrsrsssssss..........",
      "..........srsrrrssssssss..........",
      "..........ssrsrsrsssssss..........",
      "..........srrrsrrsssssss..........",
      ".........srsrsrsrssssssss.........",
      ".........srrsrs....ssssss.........",
      "........ssrss........sssss........",
      "........srss..........ssss........",
      ".......srsrs..........sssss.......",
      "......vwvwv............vvvvv......",
      ".....vwvwvv............vvvvvv.....",
      "....srsrrrs............sssssss....",
      "....ssrsrss............sssssss....",
    ],
  },
  // The Colosseum: 3 tiers of arches and the attic on the tall side, and the lower, broken side on
  // the right. c the stone, l its lit ledges, h its shade, k the arches, d the inner ring in shade.
  Rome: {
    colors: {
      c: "#e6d0a4",
      l: "#f6e6c4",
      h: "#b49872",
      k: "#5a4430",
      d: "#c4aa80",
    },
    rows: [
      "llccccccccccccccccccccccccccccc.............................",
      "llccccccccccccccccccccccccccccccc...........................",
      "llccccccccccccccccccccccccccccccc...........................",
      "llckkccckkccckkccckkccckkccckkcccc..........................",
      "llcccccccccccccccccccccccccccccccccc........................",
      "llcccccccccccccccccccccccccccccccccc........................",
      "llllllllllllllllllllllllllllllllllllc.......................",
      "llccccccccccccccccccccccccccccccccccddddddddddddddddddddddhh",
      "llkcccckcccckcccckcccckcccckcccckcccdkddddkddddkddddkddddkhh",
      "lkkkcckkkcckkkcckkkcckkkcckkkcckkkcckkkddkkkddkkkddkkkddkkkh",
      "lkkkcckkkcckkkcckkkcckkkcckkkcckkkcckkkddkkkddkkkddkkkddkkkh",
      "lkkkcckkkcckkkcckkkcckkkcckkkcckkkcckkkddkkkddkkkddkkkddkkkh",
      "lkkkllkkkllkkkllkkkllkkkllkkkllkkkllkkkcckkkcckkkcckkkcckkkh",
      "llccccccccccccccccccccccccccccccccccddddddddddddddddddddddhh",
      "llkcccckcccckcccckcccckcccckcccckcccdkddddkddddkddddkddddkhh",
      "lkkkcckkkcckkkcckkkcckkkcckkkcckkkcckkkddkkkddkkkddkkkddkkkh",
      "lkkkcckkkcckkkcckkkcckkkcckkkcckkkcckkkddkkkddkkkddkkkddkkkh",
      "lkkkcckkkcckkkcckkkcckkkcckkkcckkkcckkkddkkkddkkkddkkkddkkkh",
      "lkkkcckkkcckkkcckkkcckkkcckkkcckkkcckkkddkkkddkkkddkkkddkkkh",
      "lkkkllkkkllkkkllkkkllkkkllkkkllkkkllkkkcckkkcckkkcckkkcckkkh",
      "llccccccccccccccccccccccccccccccccccddddddddddddddddddddddhh",
      "llkcccckcccckcccckcccckcccckcccckcccdkddddkddddkddddkddddkhh",
      "lkkkcckkkcckkkcckkkcckkkcckkkcckkkcckkkddkkkddkkkddkkkddkkkh",
      "lkkkcckkkcckkkcckkkcckkkcckkkcckkkcckkkddkkkddkkkddkkkddkkkh",
      "lkkkcckkkcckkkcckkkcckkkcckkkcckkkcckkkddkkkddkkkddkkkddkkkh",
      "hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh",
    ],
  },
};
// Where the landmarks stand in the scene: the left side, in grid steps. No other building stands on the
// landmark's spot, so it shows clearly against the mountains.
export const LANDMARK_X = 222;

// The width of a landmark, in grid steps.
function getLandmarkWidth(landmark) {
  return landmark.rows[0].length * FINE_PIXEL;
}

// True when a building from left to right, in the scene's own x, would stand on the landmark's spot.
function isOnLandmarkSpot(left, right) {
  if (shownLandmark === null) {
    return false;
  }
  if (right > LANDMARK_X - 2 && left < LANDMARK_X + getLandmarkWidth(LANDMARKS[shownLandmark]) + 2) {
    return true;
  }
  return false;
}

// Each building has a place this wide in the world, and stands at a random x in it.
const BUILDING_SPACING = 7;
const LOWEST_BUILDING = 5;
const TALLEST_EXTRA = 17;
// Some places have no building, so the far forest shows between groups of buildings.
const EMPTY_PLACE_SHARE = 0.15;
// The buildings are mixed toward this dark grey, so they stand out from the far mountains.
const BUILDING_GREY = "#3a4256";
const WINDOW_GLOW = "#ffd98a";

// The roof of a building: "flat", "setback" (a tall tower with a narrower top part) or "sloped"
// (a low building with a roof in steps).
const TOWER_HEIGHT = 12;

function getRoofKind(place, width, height) {
  const chance = pseudoRandom(place, 77);
  if (height >= TOWER_HEIGHT && chance < 0.5) {
    return "setback";
  }
  if (height < TOWER_HEIGHT && width >= 5 && chance < 0.35) {
    return "sloped";
  }
  return "flat";
}

// The buildings of a place in the world: { left, right, height, hasAntenna, roofKind }, or null for
// an empty place.
function getBuilding(place) {
  if (pseudoRandom(place, 71) < EMPTY_PLACE_SHARE) {
    return null;
  }
  const width = 4 + Math.round(pseudoRandom(place, 72) * 4);
  const left = place * BUILDING_SPACING + Math.round(pseudoRandom(place, 73) * 2);
  // Most buildings are low, a few are towers.
  const heightShare = pseudoRandom(place, 74) * pseudoRandom(place, 75);
  const height = LOWEST_BUILDING + Math.round(heightShare * TALLEST_EXTRA);
  const roofKind = getRoofKind(place, width, height);
  return { left, right: left + width, height, hasAntenna: pseudoRandom(place, 76) < 0.2, roofKind };
}

// Draws the buildings between fromX and toX, in the scene's own x. colors.nightShare (see camera.js)
// is 0 by day and 1 at night, for the windows. getHeightShare lowers the buildings near the sea, like
// the mountains (see joins.js).
export function drawSkyline(colors, fromX = 0, toX = WIDTH, getHeightShare = () => 1) {
  if (!isSkylineShown) {
    return;
  }
  const bodyColor = mixColors(colors.farMountain, BUILDING_GREY, 0.55);
  const dayWindowColor = mixColors(bodyColor, "#c8d4e8", 0.3);
  // The left side of each building catches more light, so it stands out from the one behind it.
  const litSideColor = mixColors(bodyColor, "#c8d4e8", 0.12);
  const baseY = HORIZON_Y - 1;
  const firstPlace = Math.floor((fromX + worldOffsetX) / BUILDING_SPACING) - 1;
  const lastPlace = Math.ceil((toX + worldOffsetX) / BUILDING_SPACING);
  for (let place = firstPlace; place <= lastPlace; place++) {
    const building = getBuilding(place);
    if (building === null) {
      continue;
    }
    // The building in the scene's own x, cut to the part between fromX and toX.
    const left = Math.max(fromX, building.left - worldOffsetX);
    const right = Math.min(toX, building.right - worldOffsetX);
    if (right <= left || isOnLandmarkSpot(left, right)) {
      continue;
    }
    const height = toFinePixel(building.height * getHeightShare((left + right) / 2));
    if (height < 1) {
      continue;
    }
    const topY = baseY - height;
    drawBuilding(left, right, topY, baseY, building, bodyColor, litSideColor);
    if (building.hasAntenna && right - left >= 2) {
      ctx.fillStyle = bodyColor;
      ctx.fillRect(toFinePixel((left + right) / 2), topY - 3, FINE_PIXEL, 3);
    }
    if (building.roofKind === "setback" && right - left >= 3) {
      // The top part is narrower, so each part gets its own windows.
      const setbackY = toFinePixel(topY + height * 0.35);
      drawWindows(left + 1, right - 1, topY, setbackY + 1, building, colors.nightShare, dayWindowColor);
      drawWindows(left, right, setbackY, baseY, building, colors.nightShare, dayWindowColor);
    } else {
      drawWindows(left, right, topY, baseY, building, colors.nightShare, dayWindowColor);
    }
  }
  drawStreetLights(fromX, toX, baseY, colors.nightShare, getHeightShare);
  if (shownLandmark !== null && fromX <= LANDMARK_X && toX >= LANDMARK_X + getLandmarkWidth(LANDMARKS[shownLandmark])) {
    drawLandmark(LANDMARKS[shownLandmark], colors.farMountain, baseY);
  }
}

// How much of its own colors a landmark keeps. The rest is the far mountain color, so the landmark
// looks a bit far away, and the dusk and the night darken it like the mountains.
const LANDMARK_COLOR_SHARE = 0.85;

// A landmark stands on the shore, in its own colors, mixed a little with the far mountains.
function drawLandmark(landmark, farMountainColor, baseY) {
  const palette = {};
  for (const [letter, color] of Object.entries(landmark.colors)) {
    palette[letter] = mixColors(farMountainColor, color, LANDMARK_COLOR_SHARE);
  }
  const topY = baseY - landmark.rows.length * FINE_PIXEL;
  drawColorPicture(landmark.rows, palette, LANDMARK_X, topY, FINE_PIXEL);
}

// The street lights stand this far apart along the shore, in grid steps, and this high above the
// bottom of the buildings, just above the shore line that the seasons draw over the bottom.
const STREET_LIGHT_SPACING = 4;
const STREET_LIGHT_HEIGHT = 3;

// At night, a row of small lights along the shore, under the buildings. They stand at places in the
// world, like the buildings, and none stand where the land sinks into the sea.
function drawStreetLights(fromX, toX, baseY, nightShare, getHeightShare) {
  if (nightShare <= 0) {
    return;
  }
  ctx.fillStyle = WINDOW_GLOW;
  ctx.globalAlpha = nightShare;
  const firstX = Math.ceil((fromX + worldOffsetX) / STREET_LIGHT_SPACING) * STREET_LIGHT_SPACING - worldOffsetX;
  for (let x = firstX; x < toX; x += STREET_LIGHT_SPACING) {
    if (getHeightShare(x) > 0.5) {
      ctx.fillRect(x, baseY - STREET_LIGHT_HEIGHT, FINE_PIXEL, FINE_PIXEL);
    }
  }
  ctx.globalAlpha = 1;
}

// Rows of small windows: light grey by day. At night some of them glow. pseudoRandom picks which ones,
// the same in every frame.
// The body of a building, with its roof and a lit left edge. A tower with a setback is 1 step
// narrower on each side in its top part. A sloped roof goes up in steps of 1 fine pixel to a ridge.
function drawBuilding(left, right, topY, baseY, building, bodyColor, litSideColor) {
  const height = baseY - topY;
  let bodyTopY = topY;
  if (building.roofKind === "setback" && right - left >= 3) {
    bodyTopY = toFinePixel(topY + height * 0.35);
    ctx.fillStyle = bodyColor;
    ctx.fillRect(left + 1, topY, right - left - 2, bodyTopY - topY);
    ctx.fillStyle = litSideColor;
    ctx.fillRect(left + 1, topY, FINE_PIXEL, bodyTopY - topY);
  }
  if (building.roofKind === "sloped") {
    ctx.fillStyle = bodyColor;
    for (let step = 1; step <= 3; step++) {
      const inset = step * FINE_PIXEL * 1.5;
      if (right - left - 2 * inset > 0) {
        ctx.fillRect(left + inset, topY - step * FINE_PIXEL, right - left - 2 * inset, FINE_PIXEL);
      }
    }
  }
  ctx.fillStyle = bodyColor;
  ctx.fillRect(left, bodyTopY, right - left, baseY - bodyTopY);
  ctx.fillStyle = litSideColor;
  ctx.fillRect(left, bodyTopY, FINE_PIXEL, baseY - bodyTopY);
}

function drawWindows(left, right, topY, baseY, building, nightShare, dayWindowColor) {
  for (let y = topY + 1; y < baseY - 1; y += 2) {
    for (let x = toFinePixel(left + FINE_PIXEL); x < right - FINE_PIXEL; x += 1.5) {
      const isLitAtNight = pseudoRandom(x + building.left * 3, y) < 0.45;
      ctx.fillStyle = dayWindowColor;
      if (nightShare > 0 && isLitAtNight) {
        ctx.fillStyle = mixColors(dayWindowColor, WINDOW_GLOW, nightShare);
      }
      ctx.fillRect(x, y, FINE_PIXEL, FINE_PIXEL);
    }
  }
}
