// What down.json says after a check: { checkedAt, hidden, failing }. hidden: the addresses that the app leaves out. failing: each
// address that failed in the last check, with the day it failed first.
export const EMPTY = { checkedAt: null, hidden: [], failing: {} };

// More than this part of a source fails: then the source is down, or does not answer us.
const MOST_FAILING = 0.5;
// More than this part of all live videos, or of everything, would be hidden: then the check is wrong, not the cameras.
const MOST_HIDDEN_FILMS = 0.1;
const MOST_HIDDEN = 0.05;

export function isSourceOut(problems) {
  const answers = [...problems.values()];
  return answers.filter((problem) => problem !== null).length > answers.length * MOST_FAILING;
}

// sources: { ids, problems, hidesAtOnce } of each. problems: a Map with the problem of each camera, or null when it works. One that is
// not in it could not be judged, and keeps its last state, as all cameras of a source that is out. hidesAtOnce: false when a camera has
// to fail on two days, so a short outage hides nothing.
export function makeDownList(sources, last, now) {
  const checkedAt = `${now.toISOString().slice(0, 19)}Z`;
  const today = checkedAt.slice(0, 10);
  const wasHidden = new Set(last.hidden);
  const hidden = [];
  const failing = {};
  for (const { ids, problems, hidesAtOnce } of sources) {
    const isOut = isSourceOut(problems);
    for (const id of ids) {
      const isKept = isOut || !problems.has(id);
      if (!isKept && problems.get(id) === null) {
        continue;
      }
      const firstDay = last.failing[id] ?? (isKept ? undefined : today);
      if (firstDay !== undefined) {
        failing[id] = firstDay;
      }
      const isDead = !isKept && (hidesAtOnce || firstDay < today);
      if (wasHidden.has(id) || isDead) {
        hidden.push(id);
      }
    }
  }
  return { checkedAt, hidden, failing };
}

// When the new list hides too much: what works again leaves the last one, and nothing new comes in.
export function keepLastDown(down, last) {
  const { checkedAt } = down;
  const stillHidden = new Set(down.hidden);
  const hidden = last.hidden.filter((id) => stillHidden.has(id));
  const failing = Object.entries(last.failing).filter(([id]) => id in down.failing);
  return { checkedAt, hidden, failing: Object.fromEntries(failing) };
}

export function hidesTooMuch({ hidden }, films, cameras) {
  const all = new Set(hidden);
  const hiddenFilms = films.filter(({ id }) => all.has(id)).length;
  return (
    hiddenFilms > films.length * MOST_HIDDEN_FILMS ||
    all.size > (films.length + cameras.length) * MOST_HIDDEN
  );
}
