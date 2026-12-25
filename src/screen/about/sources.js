// Everybody who gives pictures of cameras, each name once, in the order of the alphabet.
export function listSources(cameras) {
  const byName = new Map(cameras.map(({ source }) => [source.name, source]));
  return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name, "en"));
}
