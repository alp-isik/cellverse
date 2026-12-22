// The time of the year in months since 1 January, as in the north (yearMonth, see getNorthMonth in season-stage.js).

// True from the first month of a span to its last one. A span can run over the new year, like [10, 14].
export function isIn([from, to], yearMonth) {
  return (yearMonth >= from && yearMonth <= to) || yearMonth + 12 <= to;
}
