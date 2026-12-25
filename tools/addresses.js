// The address of a camera in the app, made from its words.

// "Meri-Lappi, Tornio" gives "meri-lappi-tornio".
function toAddress(words) {
  const plain = words.normalize("NFD").replace(/\p{Mark}/gu, "");
  return plain
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// Gives each one its address as its id, with a number where another one has it already. taken: the addresses that are in use.
export function giveAddresses(list, getWords, taken = new Set()) {
  return list.map((one) => {
    const words = toAddress(getWords(one));
    let id = words;
    for (let number = 2; taken.has(id); number++) {
      id = `${words}-${number}`;
    }
    taken.add(id);
    return { id, ...one };
  });
}
