// For a source with a new address for each picture: finds the address of the newest one in the text of its page, or null. The page names
// the newest picture first. A page with the pictures of many cameras has the words of each one after its picture: nameInPage.
export function findPictureInPage(text, { nameInPage }) {
  const end = nameInPage === undefined ? text.length : text.indexOf(nameInPage);
  const pictures = text.slice(0, Math.max(0, end)).match(/[\w./-]+\.jpg/g) ?? [];
  return pictures.at(nameInPage === undefined ? 0 : -1) ?? null;
}
