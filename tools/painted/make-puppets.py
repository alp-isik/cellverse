"""Cuts the painted parts of the people and the animals, and writes them with their joints to src/painted/shared/puppets/.
The page bends and moves them (src/painted/puppets/).

    python tools/painted/make-puppets.py <folder with the sheets>

A person is painted in code colors, one for each material. people.webp holds numbers: which material a pixel is, and how
light. The page gives each material its color, so one person can be many. things.webp has the animals, and what people wear
or carry, in their own colors. The sheets are not in this repo (docs/painted-views.md)."""

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

from painted_pieces import grow
from puppet_sheets import ANIMALS, PEOPLE, PEOPLE_BACK, THINGS

OUT = Path(__file__).parents[2] / 'src/painted/shared/puppets'
# So many pixels are a meter, in both pictures.
METER = 150
TONES = 16
FACE, HAIR, TOP, BOTTOM, ACCENT, SHOES, ARM, LEG = range(8)
# The body of a grown person and of a child, as shares of the height.
ADULT = {'hip': 0.5, 'neck': 0.845, 'arm': 0.435, 'head': 0.138}
CHILD = {'hip': 0.465, 'neck': 0.8, 'arm': 0.42, 'head': 0.178}


def get_solid(rgb, corner):
    """True where the part is, and not the flat background: green, or pink for the animals."""
    r, g, b = (rgb[..., i].astype(int) for i in range(3))
    if corner[0] > 128:
        return ~((np.minimum(r, b) - g > 70) & (np.minimum(r, b) > 120))
    return ~((g - np.maximum(r, b) > 45) & (g > 110))


def narrow(solid):
    padded = np.pad(solid, 1)
    return solid & padded[:-2, 1:-1] & padded[2:, 1:-1] & padded[1:-1, :-2] & padded[1:-1, 2:]


def cut(sheet, box):
    """The colors of a part, without the background at its edge, and where it is."""
    left, top, right, bottom = box
    rgb = sheet[top:bottom, left:right].astype(float)
    solid = narrow(get_solid(rgb, sheet[0, 0]))
    return grow(rgb, narrow(solid), 10), solid


# What a part can be made of. Dark skin and dark gold are nearly the same color, so a part names what it has.
MADE_OF = {
    'head': [HAIR, FACE],
    'headWithCap': [HAIR, FACE, ACCENT],
    'body': [TOP, BOTTOM, ARM, HAIR],
    'dress': [TOP, BOTTOM, ARM],
    'arm': [TOP, ARM],
    'leg': [BOTTOM, LEG, SHOES],
    'bareLeg': [LEG, SHOES],
    'skirt': [BOTTOM],
}


def get_materials(rgb, kind):
    """Which material each painted pixel is. The skin of an arm, a shoulder and a leg has a number of its own: it can
    get the color of a sleeve."""
    allowed = MADE_OF[kind]
    bare = next(number for number in (FACE, ARM, LEG, BOTTOM) if number in allowed)
    r, g, b = (rgb[..., i] + 1 for i in range(3))
    material = np.full(rgb.shape[:2], bare)
    grey = (rgb.max(-1) - rgb.min(-1)) < 40
    material[grey] = HAIR
    material[(g / r < 0.56) & (r > b * 1.2) & (np.abs(g - b) < 50)] = BOTTOM
    material[(b / r < 0.5) & (g / r > 0.66)] = ACCENT
    material[(b > r * 1.25) & (b > g * 1.12) & ~grey] = TOP
    material[(b > g * 1.25) & (r > g * 1.1) & (b > r * 0.95) & ~grey] = SHOES
    if 'eg' in kind:
        material[grey] = SHOES
    material[~np.isin(material, allowed)] = bare
    return material


def resize(values, size):
    return np.array(Image.fromarray(values.astype(np.float32)).resize(size, Image.BOX))


def to_numbers(rgb, solid, material, size):
    """A smaller picture of numbers: the material that most of a pixel is, and its tone from dark to light. 0 is nothing."""
    light = rgb @ np.array([0.3, 0.59, 0.11])
    share = resize(solid, size)
    votes, tones = [], []
    for number in range(8):
        mine = solid & (material == number)
        votes.append(resize(mine, size))
        low, high = (
            np.percentile(light[mine], [2, 98]) if mine.sum() > 40 else (light.min(), light.max())
        )
        tone = np.clip((light - low) / max(24, high - low), 0, 1)
        tones.append(resize(tone * mine, size) / np.maximum(1e-6, votes[-1]))
    best = np.argmax(votes, 0)
    tone = np.take_along_axis(np.array(tones), best[None], 0)[0]
    # The mean of some painted pixels is flat: more contrast brings the folds back.
    tone = np.clip((tone - 0.5) * 1.12 + 0.5, 0, 0.999)
    return np.where(share >= 0.42, best * TONES + np.floor(tone * TONES).astype(int) + 1, 0).astype(
        np.uint8
    )


def to_picture(rgb, solid, size):
    """A smaller picture in its own colors, with a clear edge."""
    picture = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).resize(size, Image.LANCZOS)
    picture.putalpha(Image.fromarray((solid * 255).astype(np.uint8)).resize(size, Image.LANCZOS))
    return picture


class Sheet:
    """All parts in one picture, with room between them."""

    def __init__(self, width):
        self.width, self.x, self.y, self.row, self.parts = width, 2, 2, 0, []

    def add(self, image):
        width, height = image.size
        if self.x + width + 3 > self.width:
            self.x, self.y, self.row = 2, self.y + self.row + 3, 0
        place = self.x, self.y
        self.parts.append((image, place))
        self.x, self.row = self.x + width + 3, max(self.row, height)
        return place

    def save(self, mode, path, **look):
        picture = Image.new(mode, (self.width, self.y + self.row + 2))
        for image, place in self.parts:
            picture.paste(image, place)
        picture.save(path, method=6, exact=True, **look)
        print(path.name, picture.size, path.stat().st_size // 1024, 'KB')


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    folder = Path(sys.argv[1])
    sheets = {}

    def read(name):
        if name not in sheets:
            sheets[name] = np.array(Image.open(folder / name).convert('RGB'))
        return sheets[name]

    numbers, colors = Sheet(1024), Sheet(1024)

    def add_part(sheet, box, chain, scale, kind=None, is_turned=False, slim=1):
        """Lays a part in one of the 2 pictures. Gives its place there and its chain, from the corner of the part."""
        rgb, solid = cut(read(sheet), box)
        size = max(1, round(solid.shape[1] * scale * slim)), max(1, round(solid.shape[0] * scale))
        if kind is None:
            image = to_picture(rgb, solid, size)
            target = colors
        else:
            material = get_materials(rgb, kind)
            if kind == 'arm':
                # The hand is bare also under a long sleeve.
                wrist = round(chain[2][1] - box[1] - 0.03 * solid.shape[0])
                material[wrist:][material[wrist:] == ARM] = FACE
            image = Image.fromarray(to_numbers(rgb, solid, material, size))
            target = numbers
        joints = [[(x - box[0]) * scale * slim, (y - box[1]) * scale] for x, y in chain]
        if is_turned:
            image = image.transpose(Image.FLIP_LEFT_RIGHT)
            joints = [[size[0] - x, y] for x, y in joints]
        x, y = target.add(image)
        rounded = [[round(value, 1) for value in joint] for joint in joints]
        return {'x': x, 'y': y, 'width': size[0], 'height': size[1], 'chain': rounded}

    people = {}
    for name, person in PEOPLE.items():
        tall = person['meters'] * METER
        shares = CHILD if person.get('child') else ADULT
        sheet = person['sheet']
        body_box, body_chain, shoulder = person['body']
        arm_box, arm_chain = person['arm']
        leg_box, leg_chain = person['leg']
        leg_scale = shares['hip'] * tall / (leg_box[3] - 1 - leg_chain[0][1])
        body_scale = (
            (shares['neck'] - shares['hip']) * tall / (body_chain[0][1] - body_chain[-1][1])
        )
        parts = {
            'body': add_part(sheet, body_box, [*body_chain, shoulder], body_scale, 'body'),
            'arm': add_part(
                sheet,
                arm_box,
                arm_chain,
                shares['arm'] * tall / (arm_chain[-1][1] - arm_chain[0][1]),
                'arm',
                slim=person.get('slimArm', 1),
            ),
            'leg': add_part(
                sheet, leg_box, leg_chain, leg_scale, 'bareLeg' if 'skirt' in person else 'leg'
            ),
        }
        head = 'headWithCap' if person.get('cap') else 'head'
        for turn, (box, neck, chin, top) in zip(
            ['head', 'headNear', 'headAway'], person['heads'], strict=True
        ):
            scale = shares['head'] * tall / (chin - top)
            parts[turn] = add_part(sheet, box, [neck, (neck[0], top)], scale, head)
            if turn == 'head' and 'hair' in person:
                (column, row), reach = person['hair']
                parts[turn]['hair'] = [
                    round(value * scale, 1) for value in (column - box[0], row - box[1], reach)
                ]
        if 'skirt' in person:
            box, chain = person['skirt']
            parts['skirt'] = add_part(sheet, box, chain, body_scale, 'skirt')
        back = person['back']
        back_kind = 'body' if 'skirt' not in person else 'dress'
        box, neck, chin, top = back['head']
        parts['backHead'] = add_part(
            PEOPLE_BACK, box, [neck, (neck[0], top)], shares['head'] * tall / (chin - top), head
        )
        box, chain = back['body']
        scale = (shares['neck'] - shares['hip']) * tall / (chain[0][1] - chain[1][1])
        parts['backBody'] = add_part(PEOPLE_BACK, box, chain, scale, back_kind)
        box, chain = back['arm']
        scale = shares['arm'] * tall / (chain[-1][1] - chain[0][1])
        parts['backArm'] = add_part(PEOPLE_BACK, box, chain, scale, 'arm')
        box, chain = back['leg']
        scale = back.get('legShare', shares['hip']) * tall / (box[3] - 1 - chain[0][1])
        kind = 'bareLeg' if 'skirt' in person else 'leg'
        parts['backLeg'] = add_part(PEOPLE_BACK, box, chain, scale, kind)
        people[name] = {'tall': round(tall, 1), 'parts': parts}
    animals = {}
    for name, animal in ANIMALS.items():
        box, hip, shoulder, neck, tail = animal['body']
        hind, front = animal['hind'], animal['front']
        solid = cut(read(animal['sheet']), box)[1]
        back = box[1] + np.argmax(solid[:, shoulder[0] - box[0]])
        tall = shoulder[1] - back + front[0][3] - 1 - front[1][0][1]
        meter = METER * animal.get('detail', 1)
        scale = animal['meters'] * meter / tall
        # Both legs reach the ground: the hind one is a bit longer or shorter than painted.
        floor = shoulder[1] + front[0][3] - front[1][0][1]
        hind_scale = scale * (floor - hip[1]) / (hind[0][3] - hind[1][0][1])
        turned = animal.get('isTurned', [])
        parts = {'body': add_part(animal['sheet'], box, [hip, shoulder, neck, tail], scale)}
        for part in ('head', 'front', 'hind', 'tail'):
            own = hind_scale if part == 'hind' else scale
            if part == 'tail':
                own *= animal.get('tailSize', 1)
            parts[part] = add_part(animal['sheet'], *animal[part], own, is_turned=part in turned)
        (column, row), reach = animal['ear']
        corner = animal['head'][0]
        parts['head']['ear'] = [
            round(value * scale, 1) for value in (column - corner[0], row - corner[1], reach)
        ]
        animals[name] = {
            'meter': meter,
            'tall': round(animal['meters'] * meter, 1),
            'parts': parts,
        }
    things = {}
    for name, (sheet, box, hold, meters) in THINGS.items():
        things[name] = add_part(sheet, box, [hold], meters * METER / (box[2] - box[0]))
    OUT.mkdir(parents=True, exist_ok=True)
    numbers.save('L', OUT / 'people.webp', lossless=True)
    colors.save('RGBA', OUT / 'things.webp', quality=92)
    text = json.dumps(
        {'meter': METER, 'tones': TONES, 'people': people, 'animals': animals, 'things': things}
    )
    (OUT / 'puppets.json').write_text(text + '\n', encoding='utf-8', newline='\n')


main()
