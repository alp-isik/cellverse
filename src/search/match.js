// How well an entry fits what someone typed. It forgives accents, other letters and small typing mistakes.

// Letters that are not a plain letter with a mark on it.
const LETTERS = {
  æ: "ae",
  đ: "d",
  ð: "d",
  ħ: "h",
  ı: "i",
  ł: "l",
  ø: "o",
  œ: "oe",
  ß: "ss",
  þ: "th",
};
const PLAIN = /^[a-z0-9 ]*$/;

// How much more a good fit counts. The size of a place counts too: 1 for each ten times as many people.
const SAME = 1.3;
const LATER_WORD = -0.7;
const WITH_MISTAKE = -3;
// Mistakes are forgiven only when so few entries fit well, and only for places of 10,000 people and more. So each key stays fast.
const FEW = 3;
const LEAST_WEIGHT_WITH_MISTAKE = 1;
// So many letters may be wrong, for a text of so many letters or more.
const MISTAKES = [
  { letters: 8, allowed: 2 },
  { letters: 4, allowed: 1 },
];

// "Tromsø" gives "tromso", and "Xi’an" gives "xian".
export function fold(text) {
  const lower = text.toLowerCase();
  if (PLAIN.test(lower)) {
    return lower.trim();
  }
  return lower
    .normalize("NFD")
    .replace(/[\p{Mark}'’‘ʻʼʿʾ`]/gu, "")
    .replace(/[^\p{Letter}\p{Number}]+/gu, " ")
    .replace(/[æđðħıłøœßþ]/g, (letter) => LETTERS[letter])
    .trim();
}

// A start of a word is { first: "paris", later: " paris" }.
const hasWord = (text, { first, later }) => text.startsWith(first) || text.includes(later);
const toStart = (word) => ({ first: word, later: ` ${word}` });

// How many letters differ between what was typed and the start of a name. Two letters in the wrong order count as one.
function countMistakes(typed, name) {
  const width = Math.min(name.length, typed.length + 2) + 1;
  let before = [];
  let above = Array.from({ length: width }, (_, column) => column);
  for (let row = 1; row <= typed.length; row++) {
    const line = [row];
    for (let column = 1; column < width; column++) {
      const isSame = typed[row - 1] === name[column - 1];
      line[column] = Math.min(
        above[column] + 1,
        line[column - 1] + 1,
        above[column - 1] + (isSame ? 0 : 1),
      );
      const isSwapped =
        row > 1 &&
        column > 1 &&
        typed[row - 1] === name[column - 2] &&
        typed[row - 2] === name[column - 1];
      if (isSwapped) {
        line[column] = Math.min(line[column], before[column - 2] + 1);
      }
    }
    before = above;
    above = line;
  }
  return Math.min(...above);
}

// typed: all of the text as one start. words: each word of it.
function scoreFit({ key, moreKey }, typed, words) {
  if (key.startsWith(typed.first)) {
    return key === typed.first ? SAME : 0;
  }
  if (key.includes(typed.later)) {
    return LATER_WORD;
  }
  // "paris france": each word starts one of the name or of what stands next to it.
  const isInBoth = words.every((word) => hasWord(key, word) || hasWord(moreKey, word));
  return isInBoth ? LATER_WORD : null;
}

const getKeys = ({ key, secondKeys = [] }) => [key, ...secondKeys];

// The best fit of all names of an entry, or null.
function scoreNames(entry, typed, words) {
  const fit = scoreFit(entry, typed, words);
  if (entry.secondKeys === undefined) {
    return fit;
  }
  const { secondKeys, moreKey } = entry;
  const fits = secondKeys.map((key) => scoreFit({ key, moreKey }, typed, words));
  return [fit, ...fits].reduce((best, one) =>
    one !== null && one > (best ?? -Infinity) ? one : best,
  );
}

function findWithMistakes(entries, typed) {
  const allowed = MISTAKES.find(({ letters }) => typed.length >= letters)?.allowed ?? 0;
  if (allowed === 0) {
    return [];
  }
  // One of the first letters is right, near its place: a cheap look that leaves out most entries.
  const starts = [...typed.slice(0, allowed + 1)];
  const canFit = (key) =>
    key.length >= typed.length - allowed &&
    starts.some((letter) => key.slice(0, 2 * allowed + 1).includes(letter));
  const large = entries.filter(({ weight }) => weight >= LEAST_WEIGHT_WITH_MISTAKE);
  return large.flatMap((entry) => {
    const keys = getKeys(entry).filter(canFit);
    const mistakes = Math.min(...keys.map((key) => countMistakes(typed, key)));
    return mistakes > 0 && mistakes <= allowed
      ? [{ entry, score: entry.weight + WITH_MISTAKE * mistakes }]
      : [];
  });
}

// entries: { key, secondKeys, moreKey, weight }. All keys are folded. secondKeys: its other names, if it has some. weight says how
// important the entry is.
// Gives the best ones, the best first.
export function findBest(entries, text, most) {
  const typed = fold(text);
  if (typed === "") {
    return [];
  }
  const start = toStart(typed);
  const words = typed.split(" ").map(toStart);
  const found = [];
  for (const entry of entries) {
    const fit = scoreNames(entry, start, words);
    if (fit !== null) {
      found.push({ entry, score: entry.weight + fit });
    }
  }
  if (found.length < FEW) {
    const known = new Set(found.map(({ entry }) => entry));
    found.push(...findWithMistakes(entries, typed).filter(({ entry }) => !known.has(entry)));
  }
  return found
    .sort((a, b) => b.score - a.score)
    .slice(0, most)
    .map(({ entry }) => entry);
}
