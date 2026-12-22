"""Cuts the painted parts of the birds, and writes them to src/painted/shared/puppets/birds.webp and birds.json.
The page lays them on a small 3D body, that flies, lands and stands (src/painted/birds/).

    python tools/painted/make-birds.py <folder with the sheets>

A sheet has 4 birds, one under the other. Each row: the body, the closed wing, the open wing from above and from below, and the
tail as a fan. The sheets are not in this repo (docs/painted-views.md)."""

import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image

from bird_sheets import BIRDS
from painted_pieces import grow

OUT = Path(__file__).parents[2] / 'src/painted/shared/puppets'
WIDTH = 1024
# How long an open wing is in the picture, in pixels. All parts of a bird have a size of their own.
SIZES = {'body': 210, 'folded': 170, 'top': 250, 'under': 250, 'tail': 84}
# The net over a part: columns and rows.
NETS = {'body': (14, 9), 'folded': (6, 3), 'top': (10, 3), 'under': (10, 3), 'tail': (3, 4)}


def get_solid(rgb):
    r, g, b = (rgb[..., i].astype(int) for i in range(3))
    return ~((np.minimum(r, b) - g > 70) & (np.minimum(r, b) > 120))


def get_runs(line, least):
    """The first and the last place of each run of True that is long enough."""
    edges = np.flatnonzero(np.diff(np.concatenate([[0], line.astype(int), [0]])))
    return [(a, b) for a, b in zip(edges[::2], edges[1::2], strict=True) if b - a >= least]


def get_boxes(sheet):
    """The boxes of the parts: a list of rows, each with 5 boxes from left to right."""
    solid = get_solid(sheet)
    rows = get_runs(solid.sum(1) > 2, 60)
    boxes = []
    for top, bottom in rows:
        columns = get_runs(solid[top:bottom].sum(0) > 1, 30)
        row = []
        for left, right in columns:
            inside = np.flatnonzero(solid[top:bottom, left:right].any(1))
            row.append((left, top + inside[0], right, top + inside[-1] + 1))
        boxes.append(row)
    return boxes


def narrow(solid):
    padded = np.pad(solid, 1)
    return solid & padded[:-2, 1:-1] & padded[2:, 1:-1] & padded[1:-1, :-2] & padded[1:-1, 2:]


def get_distance(solid):
    """How far each pixel is from the edge of the part, up to 90 pixels."""
    far = np.zeros(solid.shape)
    while solid.any() and far.max() < 90:
        far += solid
        solid = narrow(solid)
    return far


def whiten(rgb):
    """Takes the grey wing off a white body: grey becomes white, with a bit of the shade of its feathers."""
    light = rgb.mean(-1, keepdims=True)
    is_grey = (rgb.max(-1, keepdims=True) - rgb.min(-1, keepdims=True) < 40) & (light < 215)
    # At the breast it ends softly.
    across = np.arange(rgb.shape[1])[None, :, None] / rgb.shape[1]
    share = is_grey * np.clip((0.86 - across) / 0.3, 0, 1)
    return rgb + share * (226 + (light - 165) * 0.3 - rgb)


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    folder = Path(sys.argv[1])
    placed, x, y, high = [], 2, 2, 0
    sheets, birds = {}, {}
    for name, bird in BIRDS.items():
        if bird['sheet'] not in sheets:
            rgb = np.array(Image.open(folder / bird['sheet']).convert('RGB'))
            sheets[bird['sheet']] = rgb, get_boxes(rgb)
        sheet, boxes = sheets[bird['sheet']]
        parts = {}
        for part, box in zip(SIZES, boxes[bird['row']], strict=True):
            left, top, right, bottom = box
            rgb = sheet[top:bottom, left:right].astype(float)
            solid = narrow(get_solid(rgb))
            clean = grow(rgb, narrow(solid), 10)
            if part == 'body' and bird.get('whiten'):
                clean = whiten(clean)
            scale = SIZES[part] / max(solid.shape[1], solid.shape[0] if part == 'body' else 0)
            size = round(solid.shape[1] * scale), round(solid.shape[0] * scale)
            image = Image.fromarray(np.clip(clean, 0, 255).astype(np.uint8)).resize(
                size, Image.LANCZOS
            )
            image.putalpha(
                Image.fromarray((solid * 255).astype(np.uint8)).resize(size, Image.LANCZOS)
            )
            if x + size[0] + 4 > WIDTH:
                x, y, high = 2, y + high + 4, 0
            placed.append((image, (x, y)))
            columns, rows = NETS[part]
            # The squares of the net with nothing in them are left out.
            alpha = np.array(image)[..., 3]
            full = []
            for row in range(rows):
                for column in range(columns):
                    cell = alpha[
                        size[1] * row // rows : math.ceil(size[1] * (row + 1) / rows),
                        size[0] * column // columns : math.ceil(size[0] * (column + 1) / columns),
                    ]
                    if cell.max() > 90:
                        full.append(row * columns + column)
            parts[part] = {
                'x': x,
                'y': y,
                'width': size[0],
                'height': size[1],
                'columns': columns,
                'rows': rows,
                'full': full,
            }
            x, high = x + size[0] + 4, max(high, size[1])
            if part == 'body':
                # Half as thick as high: how far each corner of the net stands out to the side.
                far = get_distance(solid)
                places = [
                    (
                        min(solid.shape[0] - 1, round(row / rows * solid.shape[0])),
                        min(solid.shape[1] - 1, round(column / columns * solid.shape[1])),
                    )
                    for row in range(rows + 1)
                    for column in range(columns + 1)
                ]
                deep = [0.72 * math.sqrt(far[place] * far.max()) * scale for place in places]
                parts[part]['deep'] = [round(value, 1) for value in deep]
                corner, body_scale = (left, top), scale

        def on_body(place, corner=corner, scale=body_scale):
            return [round((a - b) * scale, 1) for a, b in zip(place, corner, strict=True)]

        chain = [on_body(place) for place in bird['chain']]
        painted = max(math.dist(chain[0], chain[-1]), parts['body']['width'] * 0.9)
        birds[name] = {
            'parts': parts,
            'chain': chain,
            'shoulder': on_body(bird['shoulder']),
            'hip': on_body(bird['hip']),
            # How many meters a pixel of each part is.
            'scale': {
                'body': round(bird['body'] / painted, 6),
                'wing': round(bird['wing'] / parts['top']['width'], 6),
                'tail': round(bird['tail'] / parts['tail']['width'], 6),
                'folded': round(bird['fold']['long'] / parts['folded']['width'], 6),
            },
            'wrist': bird['wrist'],
            'fold': {'at': on_body(bird['fold']['at']), 'turn': bird['fold']['turn']},
            'leg': bird['leg'],
        }
    picture = Image.new('RGBA', (WIDTH, y + high + 2))
    for image, place in placed:
        picture.paste(image, place)
    path = OUT / 'birds.webp'
    picture.save(path, method=6, quality=84, alpha_quality=80)
    print(path.name, picture.size, path.stat().st_size // 1024, 'KB')
    (OUT / 'birds.json').write_text(json.dumps(birds) + '\n', encoding='utf-8', newline='\n')


main()
