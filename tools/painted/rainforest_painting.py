"""The rainforest from the observation tower: what each part of the painting is, and where its sprites lie (see
make-whole.py). The bare painting is the same place at low water, with sandbanks and trees in bloom."""

import numpy as np

from sky_sheets import pick_clouds
from whole_painting import (
    SHEET_TOP,
    clean,
    get_distance_to,
    get_floor_away,
    make_noise,
    narrow,
    widen,
)

PAINTING = 'canopy-high.png'
BARE = 'canopy-low.png'
# The river and the roof of the forest run level up to this row.
HORIZON = 121
GREEN_SPRITES = ()
PARTS = {}
PEOPLE = 'canopy-people.png'
ANIMALS = 'canopy-animals.png'
# The column where each body stands.
MIDDLES = {
    'scientistLooks': 112,
    'scientist': 290,
    'rangerWrites': 470,
    'rangerPoints': 664,
    'photographerLooks': 880,
    'photographer': 1066,
    'visitor': 1240,
    'visitorLooks': 1425,
}
# The people are as big as next to an adult of 60 units (34.5 units for a meter) at their size 1, the boats at 2.6 units for
# a meter. The animals are a bit bigger than next to them, or nobody would see them.
SPRITES = {
    'scientistLooks': (PEOPLE, (54, 204, 175, 544), 5.5, 2),
    'scientist': (PEOPLE, (224, 204, 372, 544), 5.5, 2),
    'rangerWrites': (PEOPLE, (398, 194, 539, 544), 5.6, 2),
    'rangerPoints': (PEOPLE, (540, 190, 740, 544), 5.6, 2),
    'photographerLooks': (PEOPLE, (789, 205, 955, 544), 5.5, 2),
    'photographer': (PEOPLE, (998, 204, 1140, 544), 5.5, 2),
    'visitor': (PEOPLE, (1177, 188, 1310, 544), 5.6, 2),
    'visitorLooks': (PEOPLE, (1352, 189, 1488, 544), 5.6, 2),
    'longBoat': (PEOPLE, (27, 734, 501, 860), 13.3),
    'canoe1': (PEOPLE, (516, 749, 753, 860), 18.5),
    'canoe2': (PEOPLE, (766, 749, 1003, 860), 18.5),
    'ship': (PEOPLE, (1012, 680, 1512, 860), 7.6),
    'macawUp': (ANIMALS, (20, 88, 248, 259), 10.5, 2),
    'macawDown': (ANIMALS, (249, 176, 460, 312), 10.5, 2),
    'macaw': (ANIMALS, (484, 129, 575, 346), 10.5, 4),
    'hornbillUp': (ANIMALS, (592, 82, 806, 285), 7.7, 2),
    'hornbillDown': (ANIMALS, (790, 158, 1022, 320), 7.7, 2),
    'hornbill': (ANIMALS, (1030, 120, 1158, 322), 7.7, 4),
    'parrotUp': (ANIMALS, (1167, 104, 1331, 263), 12, 2),
    'parrotDown': (ANIMALS, (1344, 176, 1518, 317), 12, 2),
    'howler': (ANIMALS, (24, 430, 189, 620), 11, 2),
    'howlerWalks': (ANIMALS, (222, 401, 450, 602), 11, 2),
    'colobus': (ANIMALS, (458, 429, 607, 619), 11, 2),
    'colobusLeaps': (ANIMALS, (605, 418, 940, 569), 11, 2),
    'orangutan': (ANIMALS, (944, 437, 1094, 608), 9.5, 2),
    'orangutanHangs': (ANIMALS, (1139, 365, 1265, 640), 9.5, 2),
    'sloth': (ANIMALS, (1302, 428, 1505, 582), 11, 2),
    'batUp': (ANIMALS, (20, 709, 190, 888), 7.5, 2),
    'batDown': (ANIMALS, (207, 785, 378, 931), 7.5, 2),
    'toucan': (ANIMALS, (391, 758, 536, 913), 11, 4),
    'toucanFlies': (ANIMALS, (532, 778, 740, 901), 11, 2),
    'butterflyOpen': (ANIMALS, (746, 789, 863, 870), 12, 3),
    'butterflyClosed': (ANIMALS, (875, 772, 966, 870), 12, 3),
    'eagle': (ANIMALS, (973, 757, 1306, 897), 7.3, 2),
    'eagleTurns': (ANIMALS, (1306, 681, 1527, 946), 7.3, 2),
    **pick_clouds('cloudTiny', 'cloudSoft', 'cloudRagged'),
}

# The river has a color that nothing else has here.
RIVER = [(0, 372), (900, 372), (900, 690), (0, 690)]
HOUSES = [(302, 538), (392, 538), (430, 555), (430, 582), (302, 582)]
KAPOK = [
    *((690, 300), (760, 230), (860, 170), (1000, 135), (1260, 135), (1360, 185), (1440, 215)),
    *((1490, 290), (1470, 325), (1400, 355), (1310, 365), (1290, 378), (1280, 450), (1255, 450)),
    *((1225, 375), (1218, 425), (1196, 425), (1190, 372), (1150, 372), (1135, 400), (1132, 560)),
    *((1142, 632), (1110, 655), (1070, 660), (1086, 560), (1088, 400), (1072, 376), (1066, 402)),
    *((1060, 440), (1048, 440), (1046, 385), (990, 385), (988, 428), (975, 428), (972, 385)),
    *((955, 385), (952, 418), (942, 418), (940, 385), (900, 385), (890, 372), (750, 358)),
]
TRUNK = [
    *((1086, 372), (1138, 372), (1130, 420), (1132, 560), (1142, 632), (1118, 650), (1072, 656)),
    *((1085, 560),),
]
# The deck of the tower, the 3 posts and the 3 cables of its railing.
DECK = [
    *((1048, 806), (1536, 806), (1536, 946), (960, 946), (968, 928), (1000, 900), (1040, 822)),
    *((1036, 806),),
]
RAIL = [
    *((1031, 709), (1536, 709), (1536, 721), (1046, 721), (846, 946), (820, 946)),
]
POSTS = [
    [(1036, 720), (1052, 720), (1052, 820), (1036, 820)],
    [(1222, 720), (1234, 720), (1234, 812), (1222, 812)],
    [(1422, 720), (1436, 720), (1436, 812), (1422, 812)],
    [(1216, 803), (1242, 803), (1242, 814), (1216, 814)],
    [(1416, 803), (1443, 803), (1443, 814), (1416, 814)],
    [(1030, 808), (1057, 808), (1057, 821), (1030, 821)],
    [(973, 780), (988, 780), (988, 916), (973, 916)],
    [(965, 910), (1000, 910), (996, 930), (965, 930)],
    [(902, 868), (920, 868), (920, 946), (902, 946)],
]
CABLES = [(1048, 743, 1536), (1048, 765, 1536), (1048, 786, 1536)]
LOW_CABLES = [
    *((1040, 746, 988, 814), (1040, 768, 988, 842), (1040, 790, 988, 870)),
    *((974, 826, 920, 896), (974, 854, 920, 930), (974, 884, 932, 946), (904, 914, 884, 946)),
]
# The big leaves close to us in the lower left corner.
NEAR_LEAVES = [
    *((0, 580), (60, 585), (190, 650), (200, 690), (260, 720), (330, 710), (420, 725), (485, 770)),
    *((480, 850), (510, 930), (510, 946), (0, 946)),
]


def describe(p):
    r, g, b = (p.rgb[..., i] for i in range(3))
    sheet_x, sheet_y = p.x * p.unit, p.y * p.unit + SHEET_TOP

    def any_of(shapes):
        return np.any([p.on_sheet(*shape) for shape in shapes], 0)

    blue = np.median(p.rgb[10:60, 100:500], (0, 1))
    sky = (np.abs(p.rgb - blue).max(-1) < 30) & (sheet_y < 368.5)
    kapok = p.on_sheet(*KAPOK) & ~sky
    # Between its twigs, some sky is in every pixel.
    sky |= p.on_sheet(*KAPOK) & (sheet_y < 367) & (b > r + 30) & (b > g + 2)
    sky |= (sheet_y < 366) & ~widen(kapok & p.greens, 6) & ~kapok
    kapok &= ~sky
    wood = kapok & (r > g - 2) & (r > b + 2)
    wood = clean(wood, 3) | (wood & (sheet_y < 366))
    # The shaded side of the trunk is dark and greenish.
    wood |= p.on_sheet(*TRUNK) & ~(p.greens & (p.light > 0.36))
    leaves = kapok & ~wood
    # Under the horizon only the lianas belong to it, not the forest between them.
    leaves &= (sheet_y < 366) | (p.greens & (p.light > 0.3) & (b < 0.45 * g))

    river = p.on_sheet(*RIVER) & (b > r + 44) & (b > g + 18) & (p.light > 0.44)
    river = clean(river, 5)
    houses = p.on_sheet(*HOUSES) & (~p.greens) & ((r > g + 6) | (p.light > 0.55)) & ~river
    deck = p.on_sheet(*DECK)
    rail = p.on_sheet(*RAIL)
    cables = np.zeros(p.shape, bool)
    for left, row, right in CABLES:
        cables |= (sheet_x > left) & (sheet_x < right) & (np.abs(sheet_y - row) < 2.2)
    for x0, y0, x1, y1 in LOW_CABLES:
        inside = (sheet_x < x0) & (sheet_x > x1)
        line = y0 + (x0 - sheet_x) * (y1 - y0) / (x0 - x1)
        cables |= inside & (np.abs(sheet_y - line) < 3.4)
    metal = any_of(POSTS) | (cables & ~p.greens & (p.light > 0.3))

    p.fix_edges(sky)
    p.set(np.ones(p.shape, bool), 'needle')
    p.set(wood, 'bark')
    p.set(houses, 'built')
    p.set(deck | rail | metal, 'built')
    p.set(river, 'water')
    p.set(sky, 'sky')

    # How far away it all is.
    p.lay_floor(np.ones(p.shape, bool), HORIZON)
    p.away = np.minimum(p.away, 46)
    # The crowns before the near bend stand higher than the water, so the boats pass behind them.
    bank = np.interp(sheet_x, [0, 100, 180, 300, 430], [566, 582, 602, 622, 641])
    front = (sheet_y > bank) & ~river
    p.away[front] *= 0.8
    p.away[leaves | wood] = 2
    near = p.on_sheet(*NEAR_LEAVES)
    p.away[near] = np.minimum(p.away, 0.95)[near]
    # We look down on the deck, but it is much closer than the forest beside it.
    ours = deck | rail | metal
    p.away[ours] = 0.5 * np.minimum(get_floor_away(p.y, HORIZON), 1.32)[ours]
    p.away[rail | metal] = np.minimum(p.away, 0.64)[rail | metal]

    # How the wind moves it: the crowns nearest to us and the thin ends of the kapok most of all.
    green = p.has('needle')
    p.sway[green] = np.clip(0.32 / p.away[green], 0.03, 0.26)
    p.sway[leaves & ~wood] = np.clip(0.14 + np.abs(sheet_x - 1105) / 1500, 0.14, 0.4)[
        leaves & ~wood
    ]
    p.sway[near] = 0.24

    # When each pixel changes: the sandbanks grow out of the water from their middle, and the trees bloom one after the other.
    patches = 0.6 * make_noise(p.shape, 40, 24, 41) + 0.4 * make_noise(p.shape, 10, 7, 42)
    p.turn = np.clip(0.35 + 0.6 * patches, 0.2, 0.98)
    p.turn[ours | houses | wood | sky] = 1
    dry = clean(p.low_ground & widen(river, 12), 3) | (river & ~p.low_water)
    depth = np.clip(get_distance_to(river & ~dry, 60) / 34, 0, 1)
    banks = dry & ~houses & ~kapok
    p.turn[banks] = np.clip(0.9 - 0.66 * depth + 0.16 * (patches - 0.5), 0.12, 0.94)[banks]
    # The crowns of the 2 paintings do not meet on every pixel: where one has water behind them, the first one stays.
    p.turn[p.low_water & (river | ~dry) & widen(river, 30)] = 1


def fix_bare(p, bare):
    """Where one painting has sky and the other one a leaf, the first one stays."""
    r, b = (bare[..., i].astype(int) for i in (0, 2))
    is_sky = (b > 200) & (b > r + 70) & ~p.has('sky') & (p.y < HORIZON)
    keeps = widen(is_sky, 1) | narrow(p.has('built', 'bark'), 1)
    return np.where(keeps[..., None], p.rgb, bare)


def read_bare(p, bare):
    """What is water at low water, and what is sand or brown earth, for describe."""
    r, g, b = (bare[..., i].astype(int) for i in range(3))
    under = p.y > HORIZON + 1
    p.low_ground = (r > b + 14) & under
    p.low_water = (b > r + 15) & (b > g - 4) & (g > 70) & under
