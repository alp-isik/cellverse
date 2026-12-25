// The room for the sharp parts of the Earth on the graphics card: a pile of pictures of 512 pixels, a pile for their city lights, and
// a small table that tells the shader in which picture of the pile a part lies, and how much of it shows.
import { DataArrayTexture, DataTexture, LinearFilter, RedFormat, Texture, Vector3 } from "three";
import { CLOUD_LEVELS, GROUND_LEVELS, TILE_PIXELS } from "./tile-math.js";

const LIGHTS_PIXELS = 256;
// The table has a square of 32 x 32 cells for each level. A part has the cell of its column and row modulo 32, and the cell also says
// which part it is.
const SIDE = 32;
const ALL_LEVELS = [...GROUND_LEVELS, ...CLOUD_LEVELS];

function makePile(pixels, count, format) {
  const pile = new DataArrayTexture(null, pixels, pixels, count);
  if (format !== undefined) {
    pile.format = format;
  }
  pile.minFilter = LinearFilter;
  pile.magFilter = LinearFilter;
  // It starts empty, and gets its pictures one by one.
  pile.source.dataReady = false;
  pile.needsUpdate = true;
  return pile;
}

export function createTileStore(renderer, count) {
  const ground = makePile(TILE_PIXELS, count);
  const lights = makePile(LIGHTS_PIXELS, count, RedFormat);
  const cells = new Uint8Array(SIDE * SIDE * ALL_LEVELS.length * 4);
  const table = new DataTexture(cells, SIDE, SIDE * ALL_LEVELS.length);
  table.needsUpdate = true;

  function put(picture, pile, x, y, layer) {
    renderer.copyTextureToTexture(new Texture(picture), pile, null, new Vector3(x, y, layer));
    picture.close();
  }

  return {
    count,
    ground,
    lights,
    table,
    fill(layer, tile) {
      tile.pictures.forEach(({ picture, x, y }) => put(picture, ground, x, y, layer));
      if (tile.lights !== null) {
        put(tile.lights, lights, 0, 0, layer);
      }
    },
    // share: how much of the part shows, from 0 to 1.
    show({ level, row, column }, layer, share) {
      const top = ALL_LEVELS.indexOf(level) * SIDE;
      const cell = (top + (row % SIDE)) * SIDE + (column % SIDE);
      const name = [Math.floor(column / SIDE), Math.floor(row / SIDE)];
      cells.set([layer, Math.round(share * 255), ...name], cell * 4);
      table.needsUpdate = true;
    },
  };
}

const toVector = ({ columns, rows, isMercator }) =>
  `vec3(${columns}.0, ${rows}.0, ${isMercator ? "1.0" : "0.0"})`;

// Finds a sharp part in the shader. A part that has no neighbor yet fades out softly on that side.
export const TILE_SHADER = `
uniform highp sampler2DArray uGround, uLamps;
uniform highp sampler2D uTable;
const int GROUND_LEVELS = ${GROUND_LEVELS.length};
const int LAND_LEVELS = ${GROUND_LEVELS.filter(({ source }) => source === "land").length};
const int ALL_LEVELS = ${ALL_LEVELS.length};
const vec3 LEVELS[ALL_LEVELS] = vec3[](${ALL_LEVELS.map(toVector).join(", ")});

// The picture in the pile, and how much of it shows.
vec2 lookUp(int level, ivec2 cell) {
  int columns = int(LEVELS[level].x);
  cell.x = (cell.x + columns) % columns;
  ivec4 found = ivec4(texelFetch(uTable, ivec2(cell.x % ${SIDE}, level * ${SIDE} + cell.y % ${SIDE}), 0) * 255.0 + 0.5);
  bool isIt = cell.y >= 0 && found.zw == cell / ${SIDE};
  return isIt ? vec2(found.x, float(found.y) / 255.0) : vec2(0.0);
}

// Where a place lies in the pile, and in w how much of it shows. uv: the place on the map. mercator: how far down it lies there.
vec4 findTile(int level, vec2 uv, float mercator) {
  vec2 at = vec2(uv.x, LEVELS[level].z > 0.5 ? mercator : uv.y) * LEVELS[level].xy;
  ivec2 cell = ivec2(floor(at));
  vec2 inside = at - floor(at);
  vec2 here = lookUp(level, cell);
  if (here.y == 0.0) {
    return vec4(0.0);
  }
  ivec2 side = ivec2(inside.x < 0.5 ? -1 : 1, inside.y < 0.5 ? -1 : 1);
  float beside = min(here.y, lookUp(level, cell + ivec2(side.x, 0)).y);
  float under = min(here.y, lookUp(level, cell + ivec2(0, side.y)).y);
  float corner = min(min(beside, under), lookUp(level, cell + side).y);
  vec2 inner = smoothstep(vec2(0.0), vec2(0.125), min(inside, 1.0 - inside));
  float share = mix(mix(corner, beside, inner.y), mix(under, here.y, inner.y), inner.x);
  return vec4(inside, here.x, share);
}`;
