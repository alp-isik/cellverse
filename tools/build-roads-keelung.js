// Makes src/cameras/roads/keelung.json: the traffic cameras of Keelung, the harbor city in the north of Taiwan (Open Government Data
// License, version 1.0). It asks nobody: load the list into the folder first, one time, with the address below.
//
//   node tools/build-roads-keelung.js <folder>
//
// list.csv: https://www.klcg.gov.tw/wSite/public/Attachment/016/f1728008895657.csv of https://data.gov.tw/en/datasets/59458
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { pickRows, writeRows } from "./road-rows.js";

const OUT = new URL("../src/cameras/roads/keelung.json", import.meta.url);
// The list has its streets only in Chinese. A camera with no words here stays out: it did not answer, or stands next to another one.
const SPOTS = {
  "9cc4ca1c": "Jijin 1st Road, off Freeway 3",
  "41b0eff2": "Zhongzheng Road at Xiangfeng Street",
  e39b2843: "Yuanyuan Road, Nuannuan interchange",
  facd4662: "Dongxin Road at Chongfa Street",
  bf14f2af: "Mingde 1st Road at Guangming Road",
  "70cf7bac": "Xiao 2nd Road at Zhong 4th Road",
  "55c38316": "Zhongzheng Road at Xin 1st Road",
  "6972615b": "Zhengxin Road at Xin 1st Road",
  "582d9c95": "Beining Road at Xiangfeng Street",
  a1951422: "Zhongshan 1st Road, west side of the harbor",
  fe7f8d20: "Zhongzheng Road at Yi 1st Road",
  f29f13e0: "Ren 2nd Road at Ai 3rd Road",
  "1c8ebc07": "Zhong 1st Road at Xiao 2nd Road",
  a4fbca47: "Jijin 1st Road at Jijin 2nd Road",
  "79735f24": "Jijin 2nd Road, Dawulun",
  afc440ef: "Jijin 1st Road, Jijin interchange",
  "6613ea0b": "Jijin 3rd Road",
  f40905ec: "Zhongshan 2nd Road, west harbor",
  cce885d5: "Highway 62A at Donghai Street",
  d732959c: "Shijian Road at Dunan Street",
  "4e6b2984": "Zhongshan 1st Road at Zhong 1st Road",
  48603956: "Ren 1st Road at Ai 3rd Road",
  "1098d034": "Zhongzheng Road at Zhengbin Road",
  "01d5a434": "Gangxi Street at the north railway station",
  a6897937: "Zhongshan 1st Road at Gangxi Street",
  "05c7e2d9": "Ren 2nd Road at Ai 6th Road",
  "5dc09fe8": "Xin 2nd Road at Yi 4th Road",
  ed3956e0: "Maijin Road at Chang Gung Hospital",
  "86dd979f": "Highway 62A at Xiaodong Road, to the east",
  e34dd3c2: "Highway 62A at Xiaodong Road, to the west",
  e396f4c8: "Shenxi Road at Xiaodong Road",
  "108ffee4": "Anyi Road at Xiding Road",
  "6c944104": "Dean Road at Fuxing Road",
  "47668ccf": "Zhongzheng Road at Beining Road",
  "15c4860f": "Maijin Road at Leli 3rd Road",
  cc6b56ab: "Zhengbin Road",
  "7a0cfa17": "Dean Road, off the interchange",
  "2509bb1d": "Tiaohe Street at Shen'aokeng Road",
  c78e20a2: "Beining Road at Tiaohe Street",
  "98a31378": "Fuxing Road at Zhonghe Road",
  "24c20536": "Dunan Road at Qianxiang Bridge",
};

const folder = process.argv[2];
const [head, ...lines] = (await fs.readFile(`${folder}/list.csv`, "utf8"))
  .replace(/^\uFEFF/, "")
  .trim()
  .split(/\r?\n/)
  .map((line) => line.split(","));
const column = (line, name) => line[head.indexOf(name)];
const rows = lines
  .map((line) => {
    const id = column(line, "VideoStreamURL").split("/").at(-1);
    const [latitude, longitude] = ["PositionLat", "PositionLon"].map((name) =>
      Number(Number(column(line, name)).toFixed(4)),
    );
    return [id, "Keelung", SPOTS[id], latitude, longitude];
  })
  .filter(([, , spot]) => spot);
const views = rows.map((row) => ({ row, way: null }));
const kept = await pickRows(OUT, views, CAMERAS_OF_THE_WORLD);
await writeRows(OUT, kept);
console.log(`Wrote ${kept.length} of ${lines.length} cameras to ${fileURLToPath(OUT)}`);
