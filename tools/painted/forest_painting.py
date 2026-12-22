"""The forest with the hanging bridge: what each part of the painting is, and where its sprites lie (see
make-whole.py)."""

import numpy as np

from whole_painting import blur, clean, get_floor_away, make_noise

PAINTING = 'forest.png'
BARE = 'forest-bare.png'
# The gorge runs up to this row.
HORIZON = 262
GREEN_SPRITES = ()
MIDDLES = {}
BRIDGE = 'forest-bridge.png'
ANIMALS = 'forest-animals.png'
# At its size 1, an animal is as big as it is next to the people on the bridge (24 units for a meter). They have more
# pixels than that, because some of them come closer.
SPRITES = {
    'owl': (ANIMALS, (100, 40, 250, 242), 17, 3),
    'owlAsleep': (ANIMALS, (385, 40, 540, 242), 17, 3),
    'owlLooks': (ANIMALS, (650, 40, 810, 242), 17, 3),
    'owlUp': (ANIMALS, (905, 5, 1145, 242), 17, 3),
    'owlDown': (ANIMALS, (1225, 70, 1495, 242), 17, 3),
    'deer': (ANIMALS, (70, 248, 335, 502), 6),
    'deerEats': (ANIMALS, (420, 318, 690, 502), 6),
    'deerWalk1': (ANIMALS, (770, 262, 1085, 502), 6),
    'deerWalk2': (ANIMALS, (1160, 262, 1485, 502), 6),
    'stag': (ANIMALS, (40, 506, 320, 808), 6),
    'stagWalk': (ANIMALS, (360, 506, 675, 808), 6),
    'fox1': (ANIMALS, (690, 630, 1010, 796), 12, 1.5),
    'fox2': (ANIMALS, (1030, 630, 1300, 796), 12, 1.5),
    'foxSits': (ANIMALS, (1325, 600, 1465, 798), 12, 1.5),
    'squirrel': (ANIMALS, (75, 842, 235, 990), 21, 3),
    'squirrelRuns1': (ANIMALS, (325, 855, 605, 978), 21, 3),
    'squirrelRuns2': (ANIMALS, (690, 845, 890, 982), 21, 3),
    'wren': (ANIMALS, (1035, 878, 1160, 982), 24, 3),
    'wrenFlies': (ANIMALS, (1300, 835, 1445, 958), 24, 3),
    'bridge': (BRIDGE, (330, 440, 1360, 640), 2.4),
    'bridgeRail': (BRIDGE, (330, 440, 1360, 640), 2.4),
}
# The air between the trees, in the color of the bright gap.
AIR = np.array([116, 196, 192])
# The same in winter, when there are no leaves that color it.
BARE_AIR = np.array([176, 200, 214])


def keep_rail(sheet):
    """Only what is over the planks of the bridge: its ropes and posts come in front of who walks there."""
    rgb = sheet.copy()
    for x in range(330, 1360):
        share = (x - 842.5) / 480.5
        rgb[round(590 - 77 * share**2) :, x] = (0, 255, 0)
    return rgb


PARTS = {'bridgeRail': keep_rail}

LEFT_TREE = (
    *((0, 78), (362, 78), (345, 140), (325, 200), (560, 95), (560, 160), (430, 262), (310, 300)),
    *(
        (300, 440),
        (330, 432),
        (380, 440),
        (380, 535),
        (330, 560),
        (330, 640),
        (362, 700),
        (385, 760),
    ),
    *((425, 790), (430, 945), (0, 945)),
)
RIGHT_TREE = (
    *((1370, 78), (1536, 78), (1536, 945), (1365, 945), (1385, 850), (1380, 700), (1378, 565)),
    *((1310, 530), (1310, 432), (1378, 432)),
)
STREAM = (
    *(
        (925, 725),
        (985, 735),
        (985, 765),
        (925, 775),
        (920, 805),
        (880, 830),
        (900, 870),
        (930, 890),
    ),
    *(
        (925, 945),
        (800, 945),
        (850, 905),
        (800, 870),
        (765, 850),
        (775, 820),
        (830, 818),
        (845, 770),
    ),
    *((900, 768), (905, 735)),
)


def describe(p):
    r, g, b = (p.rgb[..., i] for i in range(3))
    left, right = p.on_sheet(*LEFT_TREE), p.on_sheet(*RIGHT_TREE)
    # What is near is yellow green or brown. The more air lies before a thing, the more it is blue.
    blue = blur(np.clip((b - r + 14) / 105, 0, 1), 1.6 * p.unit)
    trees = clean((left | right) & (blue < 0.4), 7)
    p.away = 0.75 * np.exp(blue * np.log(9 / 0.75))
    floor = p.y > HORIZON + 4
    p.away = np.where(floor, np.minimum(p.away, get_floor_away(p.y, HORIZON) * 0.9), p.away)
    leaves_near = clean((g > 120) & (b < 84) & (g > b + 66) & (p.y < 140), 3)
    p.away[leaves_near] = 0.55
    p.away[trees] = 0.5
    ferns = p.on_sheet(
        *(
            (0, 720),
            (100, 715),
            (230, 810),
            (330, 850),
            (400, 830),
            (540, 815),
            (620, 880),
            (620, 945),
        ),
        *((0, 945),),
    ) | p.on_sheet((1140, 945), (1150, 890), (1330, 775), (1536, 715), (1536, 945))
    p.away[ferns & (p.y > 300)] = 0.4
    # Steps that nobody sees make a small file.
    p.away = np.exp(np.round(np.log(p.away) * 30) / 30)
    stream = p.on_sheet(*STREAM) & (b > 118) & (b > r + 6) & (p.light > 0.36)
    stream = clean(stream, 5)
    soften_air(p, trees | leaves_near | (ferns & (p.y > 300)))
    moss = p.greens & (trees | (floor & (r > 88)))
    p.set(p.greens, 'leaf')
    p.set((blue > 0.45) & ~p.greens & ~floor, 'bark')
    p.set(trees & ~p.greens, 'bark')
    p.set(moss | (ferns & p.greens), 'grass')
    p.set(stream, 'stream')
    platforms = p.on_sheet(
        (155, 430), (402, 430), (402, 530), (265, 625), (232, 625), (232, 525), (155, 500)
    )
    platforms |= p.on_sheet(
        (1285, 432), (1536, 432), (1536, 520), (1480, 590), (1310, 530), (1285, 500)
    )
    p.set(platforms & (r > b + 24) & (r > g + 6), 'built')
    for x in (389, 1300):
        glass = p.on_sheet((x - 8, 470), (x + 8, 470), (x + 8, 492), (x - 8, 492))
        p.set(glass & (p.light > 0.42), 'window')
    # The leaves go one clump after the other, the thin ones at the ends of the branches first.
    clumps = 0.7 * make_noise(p.shape, 12 * p.unit, 9 * p.unit, 11)
    leaf = np.random.default_rng(12).random((p.shape[0] // 4 + 1, p.shape[1] // 5 + 1))
    clumps += 0.3 * leaf.repeat(4, 0).repeat(5, 1)[: p.shape[0], : p.shape[1]]
    p.turn = np.round(np.clip(0.06 + 0.88 * clumps, 0.02, 0.98) * 20) / 20
    set_stream(p, stream)
    leaves = p.has('leaf')
    p.sway[leaves] = np.where(leaves_near, 0.75, 0.24)[leaves]
    p.sway[ferns & p.has('grass')] = 0.4
    p.snow_late[p.has('leaf', 'bark') & (blue > 0.5)] = 0.16


def soften_air(p, near):
    """The far trees stand in more air than the painter gave them: the picture gets its depth back."""
    share = np.clip((np.log(p.away) - np.log(0.8)) / np.log(9 / 0.8), 0, 1) * 0.42
    share = np.where(near, 0, blur(share, p.unit))
    p.add_air(AIR, BARE_AIR, share)


def set_stream(p, stream):
    """How far a pixel of the stream is from its left bank to its right one, and how white the painter made it."""
    for row in range(p.shape[0]):
        columns = np.where(stream[row])[0]
        if len(columns) == 0:
            continue
        for part in np.split(columns, np.where(np.diff(columns) > 30)[0] + 1):
            p.sway[row, part] = (part - part[0] + 1) / (len(part) + 1)
    p.turn[stream] = np.clip((p.light - 0.5) / 0.38, 0, 1)[stream]
