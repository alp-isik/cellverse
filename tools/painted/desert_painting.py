"""The hot desert with its giant dune and the oasis: what each part of the painting is, and where its sprites lie (see
make-whole.py). There is no second painting: the sand looks the same all year, and only the field gets ripe."""

import numpy as np

from sky_sheets import pick_clouds
from whole_painting import (
    SHEET_TOP,
    blur,
    clean,
    get_floor_away,
    make_noise,
    narrow,
    widen,
)

PAINTING = 'desert-day.png'
BARE = None
# The basin with the pool is one level floor.
HORIZON = 163
GREEN_SPRITES = ()
PARTS = {}
# The column where each body stands.
MIDDLES = {
    'herder1': 150,
    'herder2': 385,
    'gardenerHoes': 580,
    'gardener': 858,
    'hiker1': 125,
    'hiker2': 320,
    'hikerLooks': 545,
}
PEOPLE = 'desert-people.png'
ANIMALS = 'desert-animals.png'
# The birds of passage are the ones of the dry hills.
BIRDS = 'hills-animals.png'
# At its size 1, everything is as big as next to an adult of 60 units (34.5 units for a meter).
SPRITES = {
    'herder1': (PEOPLE, (42, 72, 246, 354), 4.6),
    'herder2': (PEOPLE, (327, 70, 431, 353), 4.6),
    'gardenerHoes': (PEOPLE, (525, 120, 712, 355), 4.7),
    'gardener': (PEOPLE, (779, 71, 952, 355), 4.7),
    'basket1': (PEOPLE, (1037, 79, 1244, 355), 4.8),
    'basket2': (PEOPLE, (1335, 74, 1446, 354), 4.8),
    'boyKicks': (PEOPLE, (18, 445, 190, 647), 4),
    'boyRuns': (PEOPLE, (199, 446, 336, 647), 4),
    'girlRuns': (PEOPLE, (380, 451, 505, 649), 4.1),
    'girlKicks': (PEOPLE, (512, 449, 685, 649), 4.1),
    'ball': (PEOPLE, (512, 585, 551, 632), 4.1),
    'familyTalks': (PEOPLE, (687, 431, 1105, 656), 4.9, 2),
    'familyPours': (PEOPLE, (1105, 433, 1520, 656), 4.9, 2),
    'hiker1': (PEOPLE, (55, 716, 200, 971), 4.3),
    'hiker2': (PEOPLE, (251, 713, 417, 971), 4.3),
    'hikerLooks': (PEOPLE, (496, 713, 606, 971), 4.3),
    'sandboard': (PEOPLE, (657, 741, 916, 960), 4.4),
    'truck': (PEOPLE, (968, 735, 1513, 968), 3.4),
    'camel1': (ANIMALS, (38, 84, 323, 285), 2.4),
    'camel2': (ANIMALS, (386, 82, 627, 282), 2.4),
    'camel3': (ANIMALS, (647, 87, 930, 282), 2.4),
    'camelDrinks': (ANIMALS, (974, 90, 1199, 282), 2.4),
    'camelLies': (ANIMALS, (1254, 123, 1507, 279), 2.4),
    'calf1': (ANIMALS, (36, 388, 176, 519), 2.6),
    'calf2': (ANIMALS, (213, 385, 340, 519), 2.6),
    'donkey2': (ANIMALS, (562, 381, 725, 519), 2.7),
    'donkeyEats': (ANIMALS, (744, 412, 904, 519), 2.7),
    'fennec1': (ANIMALS, (930, 421, 1076, 517), 6.4, 2),
    'fennec2': (ANIMALS, (1094, 414, 1223, 517), 6.4, 2),
    'fennecSits': (ANIMALS, (1235, 390, 1339, 519), 7, 2),
    'fennecDigs': (ANIMALS, (1360, 425, 1489, 516), 6.4, 2),
    'lizard': (ANIMALS, (24, 609, 217, 704), 9.5, 3),
    'lizardRuns': (ANIMALS, (228, 645, 410, 704), 9.5, 3),
    'dove': (ANIMALS, (428, 621, 527, 704), 9, 3),
    'dovePecks': (ANIMALS, (549, 645, 672, 704), 10, 3),
    'doveUp': (ANIMALS, (699, 575, 808, 699), 9, 3),
    'doveDown': (ANIMALS, (824, 634, 948, 720), 9, 3),
    'sandgrouseUp': (ANIMALS, (981, 584, 1116, 691), 9, 3),
    'sandgrouseDown': (ANIMALS, (1129, 623, 1263, 720), 9, 3),
    'dragonflyUp': (ANIMALS, (1294, 617, 1385, 682), 15, 4),
    'dragonflyFlat': (ANIMALS, (1416, 640, 1507, 680), 15, 4),
    'roadrunner1': (ANIMALS, (25, 831, 270, 949), 10, 3),
    'roadrunner2': (ANIMALS, (301, 805, 462, 957), 10, 3),
    'coyote1': (ANIMALS, (484, 819, 718, 952), 5),
    'coyote2': (ANIMALS, (752, 818, 951, 956), 5),
    'coyoteStands': (ANIMALS, (980, 795, 1186, 959), 5),
    'datesRipe': (ANIMALS, (1223, 783, 1339, 965), 6, 2),
    'datesGreen': (ANIMALS, (1388, 786, 1498, 962), 6, 2),
    'storkFlies': (BIRDS, (1198, 278, 1524, 498), 6.2),
    'swallowUp': (BIRDS, (748, 570, 926, 732), 14, 2),
    'swallowDown': (BIRDS, (952, 638, 1130, 760), 14, 2),
    **pick_clouds('streakShort', 'cloudTiny', 'cloudSoft', 'cloudRagged'),
}

# The knife edge of the big dune, from its peak down to the sand: left of it lies the sun, right of it the shade.
CREST = [
    *((512, 192), (470, 215), (436, 252), (426, 285), (436, 318), (470, 348), (505, 378)),
    *((511, 402), (490, 428), (440, 460), (410, 482), (403, 505), (420, 535), (470, 572)),
    *((540, 604), (590, 622)),
]
SHADE = [
    *CREST,
    (570, 602),
    (640, 596),
    (780, 586),
    (960, 570),
    (1110, 520),
    (1110, 496),
    (845, 398),
]
DUNE_SKYLINE = [(0, 358), (150, 325), (300, 285), (430, 235), (512, 192), (650, 280), (845, 398)]
NEAR_DUNE = [
    (-5, 734),
    (60, 742),
    (200, 772),
    (330, 808),
    (480, 852),
    (560, 884),
    (700, 950),
    (-5, 950),
]
POOL = [
    *((566, 600), (600, 590), (760, 583), (900, 590), (1060, 604), (1160, 636), (1160, 660)),
    *((880, 662), (720, 650), (610, 628)),
]
CHANNELS = [
    [(1282, 602), (1300, 600), (1352, 644), (1312, 648)],
    [(1040, 636), (1164, 632), (1164, 650), (1040, 652)],
]
HOUSE = [
    *(
        (1089, 503),
        (1092, 492),
        (1098, 490),
        (1108, 489),
        (1112, 495),
        (1135, 492),
        (1160, 495),
        (1180, 494),
        (1195, 496),
    ),
    *(
        (1215, 494),
        (1242, 496),
        (1262, 493),
        (1266, 490),
        (1278, 491),
        (1283, 496),
        (1283, 592),
        (1089, 592),
    ),
]
# Each palm: its crown (left, right, top, bottom), its trunk from the crown to the foot, and the row of its foot. The first 5
# feet are hidden: those palms stand before the big dune, and behind the house.
PALMS = [
    ((998, 1044, 444, 502), ((1019, 480), (1021, 506)), 572),
    ((1086, 1166, 426, 498), ((1122, 480), (1122, 494)), 566),
    ((1002, 1102, 388, 484), ((1055, 460), (1059, 508)), 574),
    ((1084, 1202, 328, 436), ((1141, 410), (1143, 494)), 570),
    ((1148, 1240, 400, 484), ((1195, 460), (1195, 494)), 568),
    ((1258, 1336, 394, 474), ((1298, 450), (1299, 575)), 556),
    ((1340, 1432, 398, 480), ((1385, 455), (1385, 552)), 552),
    ((1278, 1390, 336, 440), ((1336, 420), (1336, 580)), 576),
    ((1370, 1518, 294, 424), ((1440, 400), (1428, 555)), 560),
    ((806, 896, 432, 516), ((857, 495), (869, 566)), 566),
    ((902, 988, 408, 504), ((945, 475), (938, 590)), 580),
    ((828, 956, 342, 452), ((893, 430), (918, 594)), 592),
    ((928, 1082, 262, 404), ((1003, 380), (985, 590)), 588),
    ((560, 676, 384, 498), ((616, 470), (616, 600)), 599),
    ((620, 714, 426, 510), ((663, 488), (633, 602)), 600),
    ((1138, 1340, 188, 376), ((1240, 330), (1258, 590)), 592),
]
# Bushes and beds: a box, and the row of its foot.
PLANTS = [
    ((1434, 1520, 494, 555), 556),
    ((1376, 1450, 520, 560), 558),
    ((1276, 1360, 552, 592), 592),
    ((780, 1000, 540, 596), 592),
    ((596, 700, 576, 602), 599),
    ((950, 1110, 495, 606), 602),
    ((1200, 1262, 556, 592), 592),
    ((1156, 1310, 584, 636), 634),
    ((1280, 1360, 580, 606), 606),
    ((1040, 1162, 560, 646), 646),
    ((1340, 1504, 582, 634), 634),
]
WHEAT = [(1340, 582), (1504, 582), (1504, 632), (1340, 632)]
FENCE = [(1356, 540), (1536, 540), (1536, 624), (1500, 624), (1500, 588), (1356, 588)]
PANEL = [(1292, 516), (1356, 516), (1356, 590), (1292, 590)]
BUSHES = [
    ((788, 884, 704, 770), 767),
    ((1192, 1282, 674, 734), 731),
    ((1320, 1402, 788, 846), 843),
]
TUFT = [(1330, 946), (1335, 880), (1400, 790), (1465, 762), (1536, 762), (1536, 946)]
WINDOWS = [(1129, 538), (1229, 538)]


def dress_near_dune(p, mask):
    """The painter left the near dune one flat brown. It gets the soft ripples of the sand before it, and light along
    its edge."""
    fine = p.light - blur(p.light, 5)
    # Ripples from the sunny side of the big dune.
    y, x = np.mgrid[: p.shape[0], : p.shape[1]]
    source = fine[np.clip(y - 330, 0, None), (x * 0.62).astype(int)]
    edge = blur(mask * 1.0, 26)
    patches = make_noise(p.shape, 220, 60, 12) - 0.5
    tone = 1 + 0.5 * source + 0.12 * patches + 0.36 * np.clip(1 - edge, 0, 0.5)
    p.rgb = np.where(mask[..., None], p.rgb * tone[..., None], p.rgb)


def describe(p):
    r, g, b = (p.rgb[..., i] for i in range(3))
    sheet_x, sheet_y = p.x * p.unit, p.y * p.unit + SHEET_TOP

    def foot_of(row):
        """How far away a thing is that stands on this row of the sheet."""
        return float(get_floor_away((row - SHEET_TOP) / p.unit, HORIZON))

    def in_box(left, right, top, bottom):
        return (sheet_x > left) & (sheet_x < right) & (sheet_y > top) & (sheet_y < bottom)

    # Blue air between the leaves too: no plant and no sand here is blue.
    sky = (b > r + 26) & (b > g + 4) & (b > 120) & (sheet_y < 480)
    near_dune = p.on_sheet(*NEAR_DUNE) & (r < 215) & (b < 100)
    near_dune = clean(near_dune, 5)
    dress_near_dune(p, near_dune)
    p.fix_edges(sky)
    r, g, b = (p.rgb[..., i] for i in range(3))

    floor = np.ones(p.shape, bool)
    p.set(floor, 'sand')
    p.lay_floor(floor, HORIZON)
    # The big dune rises from the floor: the higher, the farther away.
    skyline = np.interp(sheet_x, *zip(*DUNE_SKYLINE, strict=True))
    crest_y = np.interp(sheet_x, [0, 560, 700], [650, 640, 600])
    shade = p.on_sheet(*SHADE) & ~sky
    dune = (sheet_x < 845) & (sheet_y > skyline - 3) & (sheet_y < crest_y) & ~sky
    high = np.clip((crest_y - sheet_y) / (640 - 192), 0, 1)
    p.away = np.where(dune, foot_of(640) * (11 / foot_of(640)) ** high, p.away)
    high = np.clip((600 - sheet_y) / (600 - 192), 0, 1)
    p.away = np.where(shade, foot_of(600) * (11 / foot_of(600)) ** high, p.away)
    far = ~sky & ~shade & (sheet_x > 860) & (sheet_y < 500)
    p.away[far] = np.minimum(p.away, 50)[far]
    p.set(far & (sheet_y < 470), 'rock')
    p.away[far & (sheet_y < 470)] = 52

    # What grows and stands in the oasis, from far to near.
    violet = (np.abs(r - b) < 62) & (g < b + 12) & (p.light < 0.5)
    is_sand = (r > 190) & (r > b + 70) & (p.light > 0.62)
    oasis = np.zeros(p.shape, bool)

    def stand(mask, kind, foot, sway=0.0):
        p.set(mask, kind)
        p.away[mask] = foot_of(foot) * 0.985
        p.sway[mask] = sway
        oasis[mask] = True

    def get_way(palm):
        (left, right, top, bottom), (heart, _), _ = palm
        way = np.hypot(
            (sheet_x - heart[0]) / (right - left),
            (sheet_y - 0.55 * top - 0.45 * bottom) / (bottom - top),
        )
        return np.where(in_box(left, right, top, bottom), way, np.inf)

    # The crowns reach into each other: each leaf belongs to the palm whose heart is the nearest.
    ways = np.stack([get_way(palm) for palm in PALMS])
    owner = np.where(np.isfinite(ways.min(0)), ways.argmin(0), -1)
    house = p.on_sheet(*HOUSE) & ~sky
    green = p.greens | ((p.light < 0.25) & (g > b))
    things = [('palm', palm, palm[2]) for palm in PALMS]
    things += [('plant', plant, plant[1]) for plant in PLANTS]
    things += [('house', None, 582), ('panel', None, 590), ('fence', None, 590)]
    things += [('fence', 'near', 622)]
    for name, thing, foot in sorted(things, key=lambda item: item[2]):
        if name == 'house':
            stand(house, 'built', foot)
        elif name == 'panel':
            stand(
                clean(p.on_sheet(*PANEL) & ((b > r) | (p.light < 0.42)) & (sheet_x > 1312), 3)
                | (p.on_sheet(*PANEL) & (b > r + 8)),
                'built',
                foot,
            )
        elif name == 'fence':
            part = p.on_sheet(*FENCE) & (~is_sand | (r - g > 62)) & ~green
            stand(part & ((sheet_x > 1500) == (thing == 'near')), 'built', foot)
        elif name == 'plant':
            (left, right, top, bottom), _ = thing
            plant = in_box(left, right, top, bottom) & ~sky & ~violet
            plant &= green | ((g > r * 0.82) & (b < 0.55 * g) & (p.light < 0.75))
            if right == 1110:
                # The pomegranate tree, with its red fruits.
                plant |= in_box(960, 1096, 500, 592) & (r > b + 60) & (g < 0.75 * r) & (r < 235)
            stand(clean(plant, 3), 'needle', foot, 0.4)
        else:
            (left, right, top, bottom), trunk, _ = thing
            (x0, y0), (x1, y1) = trunk
            middle = np.interp(sheet_y, (y0, y1), (x0, x1))
            half = np.interp(sheet_y, (y0, y1), (0.03, 0.055)) * (right - left) + 3
            wood = (np.abs(sheet_x - middle) < half) & (sheet_y > y0) & (sheet_y < y1 + 4)
            wood &= ~sky & (r > b + 18)
            # The sand beside it is as light as the light side of its bark.
            wood &= narrow(widen(wood & ~is_sand, 3), 3)
            crown = (owner == PALMS.index(thing)) & ~sky & ~violet & ~(is_sand & (g > 0.78 * r))
            crown &= green | (r > b + 18)
            # The far sand shows between the low leaves.
            crown &= ~((sheet_y > 463) & (r > 185) & (g > 0.66 * r))
            # The gray ends of dead leaves have no color of their own.
            crown |= narrow(widen(crown, 2), 2) & ~sky & (sheet_y < 463)
            stand(clean(wood, 3), 'built', foot)
            stand(crown, 'needle', foot, 0.42)
            # Only the ends of the leaves are loose. The middle of the crown holds still.
            off = np.hypot((sheet_x - middle) / (right - left), (sheet_y - y0) / (bottom - top))
            p.sway[crown] = np.clip(0.1 + 0.95 * off, 0.1, 0.6)[crown]
            p.sway[crown & (sheet_y > y0 - 6) & (np.abs(sheet_x - middle) < half)] = 0

    # Low walls around the beds.
    beds = in_box(1000, 1536, 570, 648) & ~oasis & (sheet_y < 646)
    p.set(beds & ~is_sand, 'rock')
    p.away[beds] = foot_of(640)
    garden = beds & (sheet_y < 604)
    p.away[garden] = foot_of(604)

    # The field: it gets ripe, so it is grass.
    wheat = p.on_sheet(*WHEAT) & p.has('needle')
    p.set(wheat, 'grass')
    p.sway[wheat] = 0.45
    reeds = in_box(1040, 1162, 560, 646) & p.has('needle')
    p.sway[reeds] = 0.5

    for (left, right, top, bottom), foot in BUSHES:
        bush = in_box(left, right, top, bottom) & (p.light < 0.6) & (r - b < 105)
        stand(clean(bush, 3), 'needle', foot, 0.2)
    tuft = p.on_sheet(*TUFT) & (sheet_y > 762)
    dry = tuft & ((g > 0.86 * r) | (p.light < 0.5) | (b < 0.36 * r))
    dry = clean(dry, 3) | (tuft & (sheet_y > 880) & (sheet_x > 1385))
    stand(dry, 'grass', 940, 0.75)

    # A pebble with its shadow lies in the sand.
    pebble = (sheet_y > 680) & ~widen(near_dune, 6) & ~oasis & (p.light < 0.52) & (r - b < 90)
    p.set(widen(clean(pebble, 3), 1) & ~oasis & ~near_dune, 'rock')

    pool = (b > r + 12) & (sheet_y > 578) & (sheet_y < 662) & (sheet_x < 1500)
    pool &= p.on_sheet(*POOL) | np.any([p.on_sheet(*channel) for channel in CHANNELS], 0)
    pool = narrow(widen(clean(pool, 3), 2), 2) & ~p.has('needle', 'grass')
    p.set(pool, 'water')
    p.lay_floor(pool, HORIZON)
    # The reeds before the water are not behind it, and a thin bank between water and water mirrors nothing.
    ignored = p.has('needle') & in_box(1040, 1162, 560, 662)
    ignored |= narrow(widen(pool, 9), 9) & ~pool
    p.measure_mirror(np.zeros(p.shape, bool), pool, ignored, HORIZON)

    p.away[near_dune] = 0.9
    p.set(near_dune, 'sand')

    glass = np.zeros(p.shape, bool)
    for x, y in WINDOWS:
        glass |= (np.abs(sheet_x - x) < 8) & (np.abs(sheet_y - y) < 9)
    p.set(glass & (p.light < 0.34), 'window')
    p.set(sky, 'sky')
