// The skyline of a big city: buildings along the far shore, in front of the far forest, with windows
// that light up at night, and street lights along the shore. A few famous cities also get their
// landmark. It shows while the page shows a big city: the start place, the visitor's own place or a
// searched city (see showSkylineForCity).
// Every place looks like itself: the buildings come from the style of the place (see
// places/building-styles.js), drawn in fine pixels like the landmarks (places/building-pictures.js).
// The buildings stand at places in the world (worldOffsetX), so the skyline goes on through the joins
// like the mountains. pseudoRandom gives each building its own kind, size and colors.

import { FINE_PIXEL, HORIZON_Y, WIDTH, ctx, setSceneVariant, toFinePixel, worldOffsetX } from "./canvas.js";
import { mixColors } from "./colors.js";
import { pseudoRandom } from "./math.js";
import { drawColorPicture } from "./shapes.js";
import { getCityKey, pickPlaceStyle } from "../places/place-style.js";
import { BUILDING_STYLES } from "../places/building-styles.js";
import { BUILDING_KINDS } from "../places/building-pictures.js";

// A place with at least this many people counts as a big city, with a skyline.
const BIG_CITY_POPULATION = 100000;

let isSkylineShown = false;
// The landmark of the city, a key of LANDMARKS, or null.
let shownLandmark = null;
// The building style of the city (see building-styles.js).
let buildingStyle = BUILDING_STYLES.general;

// True when the skyline shows this city's landmark: a key of LANDMARKS, like "AU/Sydney".
export function isLandmarkShown(cityKey) {
  if (shownLandmark === cityKey) {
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
// A big city gets the skyline in the building style of the place, and its landmark if it has one.
// The cached land must be drawn again, so the cache gets a new variant.
export function showSkylineForCity(city) {
  isSkylineShown = isBigCity(city);
  shownLandmark = null;
  buildingStyle = BUILDING_STYLES.general;
  if (!isSkylineShown) {
    setSceneVariant("");
    return;
  }
  const cityKey = getCityKey(city);
  if (Object.hasOwn(LANDMARKS, cityKey)) {
    shownLandmark = cityKey;
  }
  buildingStyle = pickPlaceStyle(BUILDING_STYLES, city);
  setSceneVariant("city " + cityKey);
}

// The landmarks, drawn in our own style, one character per fine pixel (half a grid step). Each landmark
// has its own colors, and "." is empty. The light comes from the left, like in the rest of the scene.
// They stand right of the lake, on the far shore, and rise well above the other buildings, so each one
// is easy to know. The key is the city's country code and name (see getCityKey), so London in Canada
// does not get Big Ben.
const LANDMARKS = {
  // The Eiffel Tower: a bronze lattice, lit on the left, with 2 platforms and an arch between the
  // legs. e the dark iron, f the lit side, g the shaded side.
  "FR/Paris": {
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
  "AU/Sydney": {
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
  "NO/Oslo": {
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
  "TR/Istanbul": {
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
  "GB/London": {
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
  "US/New York": {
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
  "JP/Tokyo": {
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
  "IT/Rome": {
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

// The colors of a building that its style does not set (see building-styles.js).
const DEFAULT_COLORS = {
  roof: "#4a4f56",
  trim: "#e8e4da",
  glass: "#4f5d70",
  rail: "#3a3a40",
  shutter: "#4d6b45",
  neon: "#ff5a5a",
};
const CHIMNEY_POT = "#b5603e";
const METAL = "#5c636e";
const WINDOW_GLOW = "#ffd98a";
// The colors for the lit side and the side in the shade.
const LIGHT = "#fff6e0";
const SHADE = "#141824";
// How much of their own colors the buildings keep by day. The rest is the far mountain color, so they
// look far away. A bit less than the landmarks, so a landmark stands out. At night they keep less, so
// they go dark and their windows glow.
const BUILDING_COLOR_SHARE = 0.78;
const NIGHT_COLOR_LOSS = 0.6;
// How many windows glow at night.
const LIT_WINDOW_SHARE = 0.45;

// The buildings of each style, by place in the world: made once, then kept, so the pictures are not
// made again each time the cache draws.
const madeBuildings = new Map();

// A kind of building from a style's list. A kind with a bigger weight comes more often.
function pickKind(kinds, chance) {
  let totalWeight = 0;
  for (const kind of kinds) {
    totalWeight += kind.weight;
  }
  let weightLeft = chance * totalWeight;
  for (const kind of kinds) {
    weightLeft -= kind.weight;
    if (weightLeft < 0) {
      return kind;
    }
  }
  return kinds[kinds.length - 1];
}

// A color from a list for the building at place. It is not the same color as the building before it,
// so 2 houses side by side do not look like one.
function pickColor(colorList, place, seed) {
  let index = Math.floor(pseudoRandom(place, seed) * colorList.length);
  const indexBefore = Math.floor(pseudoRandom(place - 1, seed) * colorList.length);
  if (index === indexBefore && colorList.length > 1) {
    index = (index + 1) % colorList.length;
  }
  return colorList[index];
}

// The building at a place in the world, in a style: { left, right, picture, colors } in grid steps, or
// null for an empty place.
function makeBuilding(place, style) {
  if (pseudoRandom(place, 71) < style.emptyShare) {
    return null;
  }
  const kind = pickKind(style.kinds, pseudoRandom(place, 78));
  const random = (seed) => pseudoRandom(place, seed);
  const isLit = (x, y) => pseudoRandom(place * 31 + x, y + 0.5) < LIT_WINDOW_SHARE;
  const picture = BUILDING_KINDS[kind.kind](random, isLit, kind);
  const width = picture[0].length * FINE_PIXEL;
  let left = place * style.spacing;
  if (!style.inRows) {
    left += toFinePixel(pseudoRandom(place, 73) * Math.max(0, style.spacing - width + 2));
  }
  const colors = {
    wall: pickColor(kind.walls, place, 110),
    roof: pickColor(kind.roofs ?? [DEFAULT_COLORS.roof], place, 111),
    trim: kind.trim ?? DEFAULT_COLORS.trim,
    glass: kind.glass ?? DEFAULT_COLORS.glass,
    rail: kind.rail ?? DEFAULT_COLORS.rail,
    shutter: kind.shutter ?? DEFAULT_COLORS.shutter,
    neon: pickColor(kind.neons ?? [DEFAULT_COLORS.neon], place, 112),
  };
  return { left, right: left + width, picture, colors };
}

function getBuilding(place, style) {
  const key = style.name + " " + place;
  if (!madeBuildings.has(key)) {
    madeBuildings.set(key, makeBuilding(place, style));
  }
  return madeBuildings.get(key);
}

// The colors for the letters of a building picture (see building-pictures.js), mixed with the far
// mountain color. The lit windows and the signs glow at night.
function getBuildingPalette(buildingColors, farMountainColor, nightShare) {
  const colorShare = BUILDING_COLOR_SHARE * (1 - NIGHT_COLOR_LOSS * nightShare);
  const toFar = (color) => mixColors(farMountainColor, color, colorShare);
  const wall = toFar(buildingColors.wall);
  const roof = toFar(buildingColors.roof);
  const glass = toFar(buildingColors.glass);
  return {
    W: wall,
    L: mixColors(wall, LIGHT, 0.22),
    S: mixColors(wall, SHADE, 0.22),
    V: mixColors(wall, SHADE, 0.1),
    T: toFar(buildingColors.trim),
    R: roof,
    Q: mixColors(roof, LIGHT, 0.2),
    K: mixColors(roof, SHADE, 0.25),
    w: glass,
    l: mixColors(glass, WINDOW_GLOW, nightShare),
    D: mixColors(wall, SHADE, 0.6),
    B: toFar(buildingColors.rail),
    G: toFar(buildingColors.shutter),
    C: toFar(CHIMNEY_POT),
    M: toFar(METAL),
    N: mixColors(toFar(buildingColors.neon), buildingColors.neon, nightShare),
  };
}

// Draws the buildings between fromX and toX, in the scene's own x. colors.nightShare (see camera.js)
// is 0 by day and 1 at night, for the windows. getHeightShare lowers the buildings near the sea, like
// the mountains (see joins.js): they sink, so their shape stays the same.
export function drawSkyline(colors, fromX = 0, toX = WIDTH, getHeightShare = () => 1) {
  if (!isSkylineShown) {
    return;
  }
  const baseY = HORIZON_Y - 1;
  const spacing = buildingStyle.spacing;
  // A wide building, like a crane, starts a few places to the left of fromX.
  const firstPlace = Math.floor((fromX + worldOffsetX) / spacing) - 3;
  const lastPlace = Math.ceil((toX + worldOffsetX) / spacing);
  // Buildings with the same colors share one palette.
  const palettes = new Map();
  for (let place = firstPlace; place <= lastPlace; place++) {
    const building = getBuilding(place, buildingStyle);
    if (building === null) {
      continue;
    }
    const left = building.left - worldOffsetX;
    const right = building.right - worldOffsetX;
    const shownLeft = Math.max(fromX, left);
    const shownRight = Math.min(toX, right);
    if (shownRight <= shownLeft || isOnLandmarkSpot(left, right)) {
      continue;
    }
    const pictureHeight = building.picture.length * FINE_PIXEL;
    const height = toFinePixel(pictureHeight * getHeightShare((shownLeft + shownRight) / 2));
    if (height < 1) {
      continue;
    }
    const paletteKey = Object.values(building.colors).join(" ");
    if (!palettes.has(paletteKey)) {
      palettes.set(paletteKey, getBuildingPalette(building.colors, colors.farMountain, colors.nightShare));
    }
    drawBuildingPicture(building.picture, palettes.get(paletteKey), left, baseY - height, shownLeft, shownRight, baseY);
  }
  drawStreetLights(fromX, toX, baseY, colors.nightShare, getHeightShare);
  if (shownLandmark !== null && fromX <= LANDMARK_X && toX >= LANDMARK_X + getLandmarkWidth(LANDMARKS[shownLandmark])) {
    drawLandmark(LANDMARKS[shownLandmark], colors.farMountain, baseY);
  }
}

// Draws a building picture with its top left corner at left, topY, only between fromX and toX and above
// bottomY. Cells of the same letter side by side are drawn as one box, so it draws fast.
function drawBuildingPicture(picture, palette, left, topY, fromX, toX, bottomY) {
  for (let row = 0; row < picture.length; row++) {
    const y = topY + row * FINE_PIXEL;
    if (y >= bottomY) {
      return;
    }
    const cells = picture[row];
    let column = 0;
    while (column < cells.length) {
      const letter = cells[column];
      let end = column + 1;
      while (end < cells.length && cells[end] === letter) {
        end++;
      }
      const color = palette[letter];
      const runLeft = Math.max(fromX, left + column * FINE_PIXEL);
      const runRight = Math.min(toX, left + end * FINE_PIXEL);
      if (color !== undefined && runRight > runLeft) {
        ctx.fillStyle = color;
        ctx.fillRect(runLeft, y, runRight - runLeft, FINE_PIXEL);
      }
      column = end;
    }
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
