// Reads a grey PNG from a fetch response into one byte per pixel, row by row. The land files and the
// world map store their values this way: red, green and blue are the same, so the red value is the byte.

export async function readGreyPngBytes(response) {
  const picture = await createImageBitmap(await response.blob());
  const canvas = document.createElement("canvas");
  canvas.width = picture.width;
  canvas.height = picture.height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(picture, 0, 0);
  const pixels = context.getImageData(0, 0, picture.width, picture.height).data;
  const bytes = new Uint8Array(picture.width * picture.height);
  for (let pixel = 0; pixel < bytes.length; pixel++) {
    bytes[pixel] = pixels[pixel * 4];
  }
  return bytes;
}
