"""The beach with the big wave: what each part of the painting is, and where its sprites lie (see make-whole.py)."""

import numpy as np

from sky_sheets import CLOUD_SPRITES, GULL_SPRITES
from whole_painting import clean

PAINTING = 'beach.png'
BARE = None
HORIZON = 207.5
GREEN_SPRITES = ()
PARTS = {}
# They stand at the same spot while she points.
# A kite hangs on the middle of its cross.
MIDDLES = {'couplePoints': 547, 'kite1': 203, 'kite2': 425}
WAVE = 'beach-wave.png'
WAVE_CELLS = [(x, y) for y in (220, 660) for x in (10, 518, 1028)]
THINGS = 'beach-things.png'
# At its size 1, an adult is 60 units tall, and a wave as high as in the picture.
SPRITES = {
    'couple': (THINGS, (75, 45, 310, 392), 5.4, 1.2),
    'couplePoints': (THINGS, (365, 45, 665, 392), 5.4, 1.2),
    'coupleCold': (THINGS, (755, 45, 995, 392), 5.4, 1.2),
    'girl1': (THINGS, (1088, 125, 1245, 392), 5.4, 1.2),
    'girl2': (THINGS, (1340, 92, 1475, 392), 5.4, 1.2),
    'hat': (THINGS, (92, 80, 182, 134), 5.4, 1.2),
    'kite1': (THINGS, (45, 440, 270, 698), 5.4),
    'kite2': (THINGS, (355, 440, 580, 698), 5.4),
    'surfer1': (THINGS, (615, 465, 862, 700), 4),
    'surfer2': (THINGS, (922, 525, 1185, 700), 4),
    'sail': (THINGS, (50, 750, 245, 960), 8, 1.5),
    'piper1': (THINGS, (275, 845, 415, 950), 11.7, 2),
    'piper2': (THINGS, (455, 845, 600, 950), 11.7, 2),
    'piper3': (THINGS, (640, 845, 780, 950), 11.7, 2),
    'piperPecks': (THINGS, (822, 850, 945, 950), 11.7, 2),
    'dogRuns': (THINGS, (1230, 805, 1480, 948), 6),
    **CLOUD_SPRITES,
    **GULL_SPRITES,
    **{
        f'wave{i + 1}': (WAVE, (x, y, x + 497, y + 290), 2.57)
        for i, (x, y) in enumerate(WAVE_CELLS)
    },
}


def describe(p):
    r, g, b = (p.rgb[..., i] for i in range(3))
    blue = np.median(p.rgb[10:200], (0, 1))
    sky = clean((np.abs(p.rgb - blue).max(-1) < 24) & (p.y < HORIZON), 3)
    # The land behind the beach: the headland, the dunes and the dry sand.
    land = p.on_sheet(
        *((640, 583), (660, 560), (720, 520), (960, 470), (1536, 420), (1536, 726), (1450, 700)),
        *((1370, 676), (1300, 655), (1230, 632), (1130, 604), (1040, 594), (890, 586)),
    )
    sea = (b > r + 26) & (g > r) & (p.y > HORIZON - 0.6) & ~land
    sea |= p.on_sheet(
        (0, 800), (590, 862), (628, 857), (662, 880), (674, 905), (655, 930), (636, 945), (0, 945)
    )
    sea = clean(sea, 9)
    p.fix_edges(sky)
    p.set(~sky & ~land, 'wet_sand')
    p.set(sea, 'water')
    p.set(land & ~sky, 'sand')
    p.set(land & ~sky & (p.x < 385) & (r > g), 'rock')
    p.set(land & ~sky & p.greens, 'grass')
    # The trees of the headland are pines: green all year.
    trees = p.on_sheet(
        *((715, 552), (780, 500), (880, 470), (1020, 470), (1140, 485), (1330, 455), (1536, 415)),
        *((1536, 470), (1380, 495), (1240, 515), (1120, 543), (950, 577), (880, 572), (800, 552)),
    )
    p.set(trees & ~sky & (g > b + 14) & (r < 190), 'needle')
    p.set(land & (r > g + 20) & (b > g + 6) & (p.x > 540), 'flower')
    p.set(sky, 'sky')
    floor = p.has('water', 'wet_sand')
    p.lay_floor(floor, HORIZON)
    rest = ~sky & ~floor
    # The dunes run away from us like the beach before them: far at the headland, near at the right edge.
    share = np.clip((p.x - 300) / 340, 0, 1)
    p.away[rest] = (26 * (2.6 / 26) ** (share**0.8))[rest]
    p.away[rest] *= np.clip(1 + (225 - p.y[rest]) / 90, 0.75, 1.6)
    p.measure_beach(floor, sea, HORIZON)
    dunes = p.has('grass', 'flower') & (p.x > 480)
    p.sway[dunes] = np.clip((p.x[dunes] - 460) / 180, 0.15, 0.6)
    p.sway[p.has('needle')] = 0.12
