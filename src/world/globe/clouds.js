// The clouds of the painted globe. The map has the clouds of one day (see tools/globe/build-earth.py). Each day gets them
// turned to another side of the Earth, and one day goes over into the next, so the sky is never the same twice in a row.

const MS_PER_DAY = 24 * 3600 * 1000;
// The golden ratio: no day has its clouds where a day near it had them.
const DAY_TURN = 0.618034;

// Gives [how far the sky of today is turned, and the one of tomorrow, in turns of the Earth, and how much of the second one shows].
export function getCloudTurns(date) {
  const days = date.getTime() / MS_PER_DAY;
  const day = Math.floor(days);
  return [(day * DAY_TURN) % 1, ((day + 1) * DAY_TURN) % 1, days - day];
}
