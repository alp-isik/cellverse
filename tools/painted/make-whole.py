"""Makes the art of a view that is one whole painting: src/painted/views/<view>/fine, pixel and first.

    python tools/painted/make-whole.py fjord <folder with the paintings>

The paintings are not in this repo. Each view has a list of its own, like fjord_painting.py: what each part of the
painting is, and where the sprites lie on their sheets. How to make one: docs/painted-views.md.
"""

import importlib
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image

from check_painting import check_painting, check_seasons
from day_sky import let_rims_fall, take_sky_out
from whole_painting import Painting, cut_frame, cut_sprite, pack_sprites

VIEWS = Path(__file__).parents[2] / 'src/painted/views'


def read(folder, name):
    return np.array(Image.open(folder / name).convert('RGB'))


def read_fog_reach(name):
    """How fast fog hides things in this view, or the number of the engine for a view that says nothing."""
    text = (VIEWS / name / 'view.js').read_text(encoding='utf-8')
    found = re.search(r'fogReach: ([\d.]+)', text)
    return float(found[1]) if found else 0.75


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    name, folder = sys.argv[1], Path(sys.argv[2])
    view = importlib.import_module(f'{name}_painting')
    painting = Painting(cut_frame(read(folder, view.PAINTING)))
    bare = cut_frame(read(folder, view.BARE)) if view.BARE else None
    # Some masks need the second painting too, like the banks of a river at low water.
    if hasattr(view, 'read_bare'):
        view.read_bare(painting, bare)
    view.describe(painting)
    check_painting(painting, getattr(view, 'STANDS_ON', ()))
    if bare is not None:
        let_rims_fall(painting, getattr(painting, 'bare', bare))
    # A view can repair the places where its 2 paintings do not meet.
    if hasattr(view, 'fix_bare'):
        bare = view.fix_bare(painting, bare)
    lowest_sky = getattr(view, 'LOWEST_SKY', 9999)
    bare = take_sky_out(painting, bare, lowest_sky)
    check_seasons(painting, bare, read_fog_reach(name), lowest_sky)
    painting.write(VIEWS / name, bare)
    # A view can make a sheet out of a painted one.
    sheets = {
        sheet: make(read(folder, source))
        for sheet, (source, make) in getattr(view, 'MADE_SHEETS', {}).items()
    }
    images = {}
    for piece, (sheet, box, unit, *detail) in view.SPRITES.items():
        if sheet not in sheets:
            sheets[sheet] = read(folder, sheet)
        more = detail[0] if detail else 1
        # A piece can be a part of another one: its list paints over the rest.
        paint_over = view.PARTS.get(piece, lambda rgb: rgb)
        image, middle, place = cut_sprite(
            paint_over(sheets[sheet]),
            box,
            unit / more,
            piece in view.GREEN_SPRITES,
            view.MIDDLES.get(piece),
        )
        images[piece] = image, more, middle, place
    # A view where nothing moves gets an empty sheet: the engine asks for one.
    pack_sprites(images, VIEWS / name)
    # The small art that shows while the fine one is on the way.
    importlib.import_module('make-first').make_first(name)


main()
