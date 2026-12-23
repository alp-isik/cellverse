"""Makes the small art that a painting shows first, while its fine art is on the way: src/painted/views/<view>/first.

    python tools/painted/make-first.py            (every view)
    python tools/painted/make-first.py fjord

It reads the finished art of the view, so make-whole.py runs it at its end. A view is about 100 KB this way, and 1200 KB in
its fine art.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image

from whole_painting import KIND

VIEWS = Path(__file__).parents[2] / 'src/painted/views'
SIZE = (640, 360)
QUALITY = 50
SPRITE_QUALITY = 40
# The sheet of the sprites is so many times smaller than the fine one. The same as in src/painted/whole/art.js.
SHEET_SCALE = 2
# So many steps are left of the numbers of a mask: { file: (red, green, blue) }. Red of the mask holds kinds, and red of the
# other one where the shore is, so they stay as they are.
STEPS = {'mask': (255, 64, 8), 'more': (255, 5, 4)}
# Their numbers mean more than one thing: the lamp of a window, and how a waterfall runs. They stay as they are too.
EXACT = [KIND['window'], KIND['stream']]


def write_painting(folder, name):
    image = Image.open(folder / f'fine/{name}.webp').convert('RGB').resize(SIZE, Image.LANCZOS)
    image.save(folder / f'first/{name}.webp', quality=QUALITY, method=6)


def write_mask(folder, name):
    numbers = np.asarray(Image.open(folder / f'pixel/{name}.webp').convert('RGB')) / 255
    steps = np.array(STEPS[name])
    few = np.round(np.round(numbers * steps) / steps * 255).astype(np.uint8)
    kind = np.asarray(Image.open(folder / 'pixel/mask.webp').convert('RGB'))[..., 0]
    exact = np.isin(kind, EXACT)
    few[exact] = np.round(numbers[exact] * 255)
    image = Image.fromarray(few)
    image.save(folder / f'first/{name}.webp', lossless=True, quality=100, method=6, exact=True)


def write_sprites(folder):
    sheet = Image.open(folder / 'fine/sprites.webp').convert('RGBA')
    width, height = (-(-side // SHEET_SCALE) for side in sheet.size)
    # A side that does not divide gets empty pixels, or every piece would move a bit.
    whole = Image.new('RGBA', (width * SHEET_SCALE, height * SHEET_SCALE))
    whole.paste(sheet)
    small = whole.resize((width, height), Image.BOX)
    small.save(folder / 'first/sprites.webp', quality=SPRITE_QUALITY, alpha_quality=50, method=6)


def make_first(name):
    folder = VIEWS / name
    (folder / 'first').mkdir(exist_ok=True)
    write_painting(folder, 'painting')
    if (folder / 'fine/bare.webp').exists():
        write_painting(folder, 'bare')
    write_mask(folder, 'mask')
    write_mask(folder, 'more')
    write_sprites(folder)


def main():
    names = sys.argv[1:] or sorted(
        path.parent.parent.name for path in VIEWS.glob('*/fine/mask.webp')
    )
    for name in names:
        make_first(name)


if __name__ == '__main__':
    main()
