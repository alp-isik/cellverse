// What a person wears and holds: it goes with the head, the back or the hand. Every thing is a small rigid part.

import { makeSkin } from "./skin.js";

const PLAIN = [1, 1, 1];
const EDGE = { row: -3, color: [0, 0, 0], alpha: 0.28 };

export function makeDress(things, meter) {
  const skins = Object.fromEntries(
    Object.entries(things).map(([name, part]) => {
      const [[x, y]] = part.chain;
      return [
        name,
        makeSkin(
          {
            ...part,
            chain: [
              [x, y],
              [x, y + 10],
            ],
          },
          { bones: 1 },
        ),
      ];
    }),
  );

  // turn: how far its lower end goes to the front.
  function add(list, name, [x, y], turn = 0, color = PLAIN, longer = 1) {
    const row = color === PLAIN ? -1 : -4;
    list.add(skins[name], { ...EDGE, start: [x + 1.4, y + 1.4], turns: [turn], longer });
    list.add(skins[name], { start: [x, y], turns: [turn], row, color, longer });
  }

  // A place on the head, next to the neck: front and up in pixels. turn: how far the head leans to the front.
  const onHead = ([x, y], turn, front, up) => [
    x + front * Math.cos(turn) + up * Math.sin(turn),
    y + front * Math.sin(turn) - up * Math.cos(turn),
  ];

  // Gives what person.js draws at each place. wears: see looks.js. holds: what is in the near hand, by its name: { stick: how
  // far its foot is before the hand, phone: how far it leans, pole: how far it points up ... }. farHolds: the far hand.
  function getThings({ wears, tall, head }, holds) {
    const crown = head.chain[0][1];
    const { farHolds = wears.bag ? { bag: true } : {} } = holds;
    const addToHead = (list, name, { neck, headTurn }, [front, up], color) =>
      add(list, name, onHead(neck, headTurn, front * tall, crown * up), -headTurn, color);
    return {
      head(list, spots) {
        const cloth = (name) => (wears[name] === true ? PLAIN : wears[name]);
        if (wears.hat) {
          addToHead(list, "hat", spots, [0.018, 0.8], cloth("hat"));
        }
        if (wears.scarf) {
          addToHead(list, "scarf", spots, [0.012, 0.34], cloth("scarf"));
        }
        if (wears.woolHat) {
          addToHead(list, "woolHat", spots, [-0.004, 0.66], cloth("woolHat"));
        }
        if (wears.woolScarf) {
          addToHead(list, "woolScarf", spots, [0.004, -0.02], cloth("woolScarf"));
        }
      },
      back(list, { shoulder, back }) {
        if (wears.rucksack) {
          add(list, "rucksack", [shoulder[0] - 0.012 * tall, shoulder[1]], back, wears.rucksack);
        }
      },
      farHand(list, { hands }) {
        for (const name of ["can", "bucket", "bag", "bread"]) {
          if (farHolds[name]) {
            add(list, name, hands.far, 0, name === "bag" ? wears.bag : PLAIN);
          }
        }
      },
      nearHand(list, { hands }) {
        const { near } = hands;
        if (holds.stick !== undefined) {
          // It stands on the ground, so many pixels before the hand.
          const foot = [near[0] + holds.stick * tall, 0];
          const turn = Math.atan2(near[0] - foot[0], near[1] - foot[1]);
          add(list, "stick", foot, turn - Math.PI, PLAIN);
        }
        for (const name of ["pole", "rod", "newspaper"]) {
          if (holds[name] !== undefined) {
            add(list, name, near, holds[name], PLAIN);
          }
        }
        if (holds.crate) {
          add(list, holds.crate, [near[0] + 0.16 * meter, near[1] + 0.04 * meter]);
        }
        if (holds.umbrella !== undefined) {
          add(list, "umbrella", near, holds.umbrella, wears.umbrella ?? PLAIN);
        }
      },
      overHand(list, { hands, hip }) {
        if (holds.net) {
          add(list, "net", [hip[0] + 0.3 * tall, hip[1] - 0.03 * tall]);
        }
        if (holds.phone) {
          add(list, "phone", hands.near, holds.phone);
        }
        if (holds.can) {
          add(list, "can", hands.near);
        }
      },
    };
  }

  return { getThings, add };
}
