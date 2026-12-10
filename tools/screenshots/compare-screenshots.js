// Compares two runs of take-screenshots.js, file by file.
//   node tools/screenshots/compare-screenshots.js before after
// Same bytes means the same pixels. A screenshot that differs is listed, so you can open both and look.
// It compares the screenshots that are in both runs. A run can hold only some cases (see the filter in
// take-screenshots.js), so a screenshot in one run only is listed, but does not count as different.

const fs = require("fs");
const path = require("path");

const OUT_DIR = path.join(__dirname, "out");

function main() {
  const firstRun = process.argv[2];
  const secondRun = process.argv[3];
  if (firstRun === undefined || secondRun === undefined) {
    console.log(
      "Give 2 run names, for example: node tools/screenshots/compare-screenshots.js before after",
    );
    process.exit(1);
  }

  const firstDir = path.join(OUT_DIR, firstRun);
  const secondDir = path.join(OUT_DIR, secondRun);
  const fileNames = fs.readdirSync(firstDir).filter((fileName) => fileName.endsWith(".png"));
  const secondFileNames = fs.readdirSync(secondDir).filter((fileName) => fileName.endsWith(".png"));

  let comparedCount = 0;
  let differentCount = 0;
  for (const fileName of fileNames) {
    const secondFile = path.join(secondDir, fileName);
    if (!fs.existsSync(secondFile)) {
      console.log("only in " + firstRun + ": " + fileName);
      continue;
    }
    comparedCount++;
    const firstBytes = fs.readFileSync(path.join(firstDir, fileName));
    const secondBytes = fs.readFileSync(secondFile);
    if (firstBytes.equals(secondBytes)) {
      console.log("same     " + fileName);
    } else {
      console.log("DIFFERS  " + fileName);
      differentCount++;
    }
  }

  for (const fileName of secondFileNames) {
    if (!fileNames.includes(fileName)) {
      console.log("only in " + secondRun + ": " + fileName);
    }
  }

  console.log(`${comparedCount} screenshots compared, ${differentCount} different.`);
  if (differentCount > 0) {
    process.exit(1);
  }
}

main();
