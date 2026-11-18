// Compares two runs of take-screenshots.js, file by file.
//   node tools/screenshots/compare-screenshots.js before after
// Same bytes means the same pixels. A screenshot that differs is listed, so you can open both and look.

const fs = require("fs");
const path = require("path");

const OUT_DIR = path.join(__dirname, "out");

function main() {
  const firstRun = process.argv[2];
  const secondRun = process.argv[3];
  if (firstRun === undefined || secondRun === undefined) {
    console.log("Give 2 run names, for example: node tools/screenshots/compare-screenshots.js before after");
    process.exit(1);
  }

  const firstDir = path.join(OUT_DIR, firstRun);
  const secondDir = path.join(OUT_DIR, secondRun);
  const fileNames = fs.readdirSync(firstDir).filter((fileName) => fileName.endsWith(".png"));

  let differentCount = 0;
  for (const fileName of fileNames) {
    const secondFile = path.join(secondDir, fileName);
    if (!fs.existsSync(secondFile)) {
      console.log("MISSING  " + fileName);
      differentCount++;
      continue;
    }
    const firstBytes = fs.readFileSync(path.join(firstDir, fileName));
    const secondBytes = fs.readFileSync(secondFile);
    if (firstBytes.equals(secondBytes)) {
      console.log("same     " + fileName);
    } else {
      console.log("DIFFERS  " + fileName);
      differentCount++;
    }
  }

  console.log(`${fileNames.length} screenshots, ${differentCount} different.`);
  if (differentCount > 0) {
    process.exit(1);
  }
}

main();
