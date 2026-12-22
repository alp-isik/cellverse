// The outline of a city on the map: a ring of [longitude, latitude].

// True when a place lies inside the ring: a line from it to the east crosses the outline an odd number of times.
export function isInArea(area, { latitude, longitude }) {
  const crossings = area.filter(([x, y], i) => {
    const [toX, toY] = area[(i + 1) % area.length];
    if (y > latitude === toY > latitude) {
      return false;
    }
    return longitude < x + ((latitude - y) / (toY - y)) * (toX - x);
  });
  return crossings.length % 2 === 1;
}
