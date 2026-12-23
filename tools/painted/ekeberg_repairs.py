"""What the painter of the view from Ekeberg got wrong, put right in both paintings before the masks are made (see
ekeberg_painting.py): the white line of the road ran into the grass beside it. Now it stays in the middle, down to the quay. Places
are pixels of the sheet."""

import numpy as np

from painted_pieces import GREY
from whole_painting import SHEET_TOP

# The lines that go: their points, and half how wide the strip is that takes the asphalt from beside it.
WRONG_LINES = [
    ([(1176, 618.5), (1212, 609), (1242, 601)], 3.2),
    ([(1150, 604.5), (1195, 598), (1226, 593)], 2.4),
]
# The middle of the road, from the bend to the quay, and how thick its line is at both ends.
MIDDLE = [
    *((480, 714), (640, 687), (720, 675.5), (820, 661.5), (853, 656.5), (920, 646.5), (987, 635.5)),
    *((1037, 627.5), (1087, 619), (1137, 611.5), (1187, 606), (1236, 602.5)),
]
THICK = 0.9, 1.9
DASH, STEP = 14, 25
PAINT = np.array([196, 190, 178])


def repair(rgb):
    rgb = rgb.astype(float)
    y, x = np.mgrid[SHEET_TOP : SHEET_TOP + rgb.shape[0], : rgb.shape[1]]
    for line, wide in WRONG_LINES:
        middle = np.interp(x, *zip(*line, strict=True))
        own = (np.abs(y - middle) < wide) & (x > line[0][0]) & (x < line[-1][0])
        rgb = np.where(own[..., None], np.roll(rgb, 8, 0), rgb)
    first, last = MIDDLE[0][0], MIDDLE[-1][0]
    middle = np.interp(x, *zip(*MIDDLE, strict=True))
    thick = np.interp(x, [first, last], THICK)
    # The last dash ends where the painted ones begin.
    is_dash = (x > first) & (x < last) & ((last - x) % STEP > STEP - DASH)
    cover = np.clip(thick / 2 + 0.5 - np.abs(y - middle), 0, 1) * is_dash
    # The trees stand before the road.
    light = rgb @ GREY / 255
    cover = cover * ((np.ptp(rgb, -1) < 24) & (light > 0.28) & (light < 0.56))
    return rgb + (PAINT - rgb) * (0.85 * cover)[..., None]
