// Somebody who lives at a view, like a cat: always at the same spot at the same hour. A view names it, with its spots:
// resident: { name, spots: [{ hours: [from, to], x, foot, side, pose }] }. The name is a figure of figures.js. hours
// may go past midnight, like [22, 6]. At an hour with no spot it is not there.

function isInHours(clock, [from, to]) {
  if (from <= to) {
    return clock >= from && clock < to;
  }
  return clock >= from || clock < to;
}

// The resident at an hour, as a list of 1 or 0 actors for figures.js.
export function getResident({ name, spots }, clock) {
  const spot = spots.find(({ hours }) => isInHours(clock, hours));
  if (spot === undefined) {
    return [];
  }
  const { x, foot, side, pose } = spot;
  return [{ name, x, foot, side, pose, isCold: false }];
}
