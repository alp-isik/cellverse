"""Makes the art of a painted view from its sheets: art.webp and art.json in src/painted/views/<view>/, for both
qualities. "sky" makes the clouds and the gulls of all views, in src/painted/shared/.

    python tools/painted/cut-view.py lake <folder with the sheets> [another folder]
    python tools/painted/cut-view.py sky <folder with the sheets>

The sheets are not in this repo. A new view gets a list like lake_sheets.py. How to make one: docs/painted-views.md.
"""

import importlib
import sys
from pathlib import Path

import numpy as np

from painted_pieces import (
    GREY,
    UNITS,
    Sheet,
    calm_greens,
    cut,
    cut_ripples,
    dress_path,
    make_group_palette,
    resize,
    take_out_green,
    to_hex,
    to_lab,
    to_numbers,
    widen,
    write_pieces,
)

PAINTED = Path(__file__).parents[2] / 'src/painted'


def find_sheet(name, folders):
    for folder in folders:
        if (folder / name).exists():
            return folder / name
    sys.exit(f'{name} is in none of these folders: {", ".join(map(str, folders))}')


def cut_piece(sheets, view, name, unit, size):
    sheet, box, cell, group = view.PIECES[name]
    rgb, solid = cut(sheets[sheet], box, cell / unit, view.SHARES.get(name, 0.5), size)
    if group in view.DRY_GROUPS:
        rgb = take_out_green(rgb)
    elif group not in view.AS_PAINTED_GROUPS:
        rgb = calm_greens(rgb)
    if name == view.PATH_PIECE:
        rgb = dress_path(rgb, unit)
    return rgb, solid


def cut_view(view_name, folders):
    view = importlib.import_module(f'{view_name}_sheets')
    names = {piece[0] for piece in view.PIECES.values()} | {view.WATER[0]}
    sheets = {n: Sheet(find_sheet(n, folders), n in view.GREEN_SHEETS) for n in names}
    for quality, unit in UNITS.items():
        cuts = {}
        for name in view.PIECES:
            summer = view.SAME_SIZE.get(name)
            size = cuts[summer][1].shape[::-1] if summer else None
            cuts[name] = cut_piece(sheets, view, name, unit, size)
        groups = {name: piece[3] for name, piece in view.PIECES.items()}
        spare = {name: columns * unit for name, columns in view.SPARE.items()}
        images, palettes = {}, {}
        for group in dict.fromkeys(groups.values()):
            members = [name for name in cuts if groups[name] == group]
            palette = make_group_palette([cuts[name] for name in members])
            palettes[group] = [to_hex(color) for color in palette]
            looks = np.vstack([[-60, 0, 0], to_lab(palette)])
            for name in members:
                images[name] = to_numbers(*cuts[name], palette)
                if name in spare:
                    images[name] = widen(images[name], looks, spare[name], unit)
        sheet, box, cell = view.WATER
        images['water'] = cut_ripples(sheets[sheet], box, cell, view.SPARE['water'], unit)
        write_pieces(
            PAINTED / 'views' / view_name / quality, 'art', images, groups, palettes, spare
        )


def cut_gull(sheet, box, cell):
    """Each pixel is the part of the bird that covers most of it: 1 the body, 2 a wing, 3 a dark tip, 4 the bill."""
    r, b = sheet.rgb[..., 0], sheet.rgb[..., 2]
    light = sheet.rgb @ GREY
    parts = [~sheet.paint, (r > 200) & (b < 120), light < 110, light < 222]
    kinds = np.select(parts, [0, 4, 3, 2], 1)
    size = round((box[2] - box[0]) / cell), round((box[3] - box[1]) / cell)
    shares = np.stack([resize((kinds == kind) * 1.0, box, size) for kind in range(1, 5)])
    return np.where(shares.sum(0) > 0.36, shares.argmax(0) + 1, 0)


def cut_sky(folders):
    sky = importlib.import_module('sky_sheets')
    sheet = Sheet(find_sheet(sky.SHEET, folders), has_green=False)
    for quality, unit in UNITS.items():
        images = {}
        for name, (box, cell) in sky.CLOUDS.items():
            rgb, solid = cut(sheet, box, cell / unit)
            tones = np.digitize(to_lab(rgb)[..., 0], sky.CLOUD_STEPS) + 1
            images[name] = np.where(solid, tones, 0)
        for name, box in sky.GULLS.items():
            images[name] = cut_gull(sheet, box, sky.GULL_CELL / unit)
        write_pieces(PAINTED / 'shared' / quality, 'sky', images, {}, {}, {})


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    name, folders = sys.argv[1], [Path(folder) for folder in sys.argv[2:]]
    if name == 'sky':
        cut_sky(folders)
    else:
        cut_view(name, folders)


main()
