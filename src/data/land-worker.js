// Unpacks the files of the sharp land beside the page: it cuts one into the land and the lights, and makes each as large as the globe
// needs it. On the page itself that would hold up the frames.
import { LAND_CUTS } from "./land-cuts.js";

addEventListener("message", async ({ data: { id, file } }) => {
  try {
    const whole = await createImageBitmap(file);
    const pictures = await Promise.all(
      LAND_CUTS.map(({ top, rows }) =>
        createImageBitmap(whole, 0, top, whole.width, rows, {
          resizeWidth: rows,
          resizeHeight: rows,
        }),
      ),
    );
    whole.close();
    postMessage({ id, pictures }, pictures);
  } catch {
    postMessage({ id, pictures: null });
  }
});
