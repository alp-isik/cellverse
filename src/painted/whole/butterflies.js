// Butterflies that go up and down from flower to flower, and rest on each one with slow wings.

import { clamp, getRandom } from "../engine/math.js";

// flowers: [{ x, y }]. count: how many butterflies. seconds: from one flower to the next, with the rest. getLook(y) gives
// { far, size } for a flower on that row.
export function drawButterflies(
  stage,
  { flowers, count, seconds = 21, getLook },
  { time, hour, weather },
) {
  if (hour.night > 0.1 || weather.rain > 0.1 || weather.isStormy) {
    return;
  }
  for (let i = 0; i < count; i++) {
    const at = time / seconds + i * 0.37;
    const number = Math.floor(at);
    const share = clamp((at - number) * 2.2);
    const pick = (n) => flowers[Math.floor(getRandom(n, 91 + i) * flowers.length)];
    const [from, to] = [pick(number), pick(number + 1)];
    const isFlying = share < 1 && from !== to;
    const open = 4 * share * (1 - share);
    const flutter = isFlying ? 3 * Math.sin(time * 6 + i) + 20 * open : 0;
    const beat = Math.floor(time * (isFlying ? 9 : 0.8) + i) % 2 === 0;
    stage.add({
      piece: beat ? "butterflyOpen" : "butterflyClosed",
      x: from.x + (to.x - from.x) * share + 8 * Math.sin(time * 1.3 + i * 2) * open,
      foot: from.y + (to.y - from.y) * share - flutter,
      ...getLook(Math.max(from.y, to.y)),
      side: to.x > from.x ? 1 : -1,
    });
  }
}
