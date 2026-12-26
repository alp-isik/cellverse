// The width of a picture from its first bytes, without decoding it.
const isJpeg = (bytes) => bytes[0] === 0xff && bytes[1] === 0xd8;
const startsWith = (bytes, word) => bytes.subarray(0, word.length).toString("latin1") === word;

// A JPEG is a row of parts: ff, the kind, and the length. The parts c0 to cf hold the size, without the three that hold tables.
const NO_SIZE = [0xc4, 0xc8, 0xcc];
function readJpegWidth(bytes) {
  let at = 2;
  while (at + 9 <= bytes.length) {
    const kind = bytes[at + 1];
    if (bytes[at] !== 0xff) {
      return null;
    }
    if (kind === 0xff) {
      at += 1;
      continue;
    }
    if (kind >= 0xc0 && kind <= 0xcf && !NO_SIZE.includes(kind)) {
      return bytes.readUInt16BE(at + 7);
    }
    at += 2 + bytes.readUInt16BE(at + 2);
  }
  return null;
}

export const isPicture = (bytes) =>
  isJpeg(bytes) || ["\x89PNG", "GIF8", "RIFF"].some((word) => startsWith(bytes, word));

// null when the bytes do not tell it.
export function readWidth(bytes) {
  if (isJpeg(bytes)) {
    return readJpegWidth(bytes);
  }
  if (startsWith(bytes, "\x89PNG") && bytes.length >= 24) {
    return bytes.readUInt32BE(16);
  }
  if (startsWith(bytes, "GIF8") && bytes.length >= 10) {
    return bytes.readUInt16LE(6);
  }
  return null;
}
