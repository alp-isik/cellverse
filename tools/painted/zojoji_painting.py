"""Tokyo from the court of the temple Zojo-ji: its great hall, with Tokyo Tower behind it (see make-whole.py). It has 5 trees
that lose their leaves, so code draws the bare ones."""

import numpy as np

from bare_trees import BARK, draw_bare_trees, draw_weeping_trees, fill_behind
from city_masks import SKY, Sheet, frost_trees, get_layers, is_sky, keep_snow_off, set_falling
from city_windows import light_behind, set_walls
from painted_pieces import GREY
from whole_painting import SHEET_TOP, SNOW_START, clean, widen
from zojoji_windows import WALLS

PAINTING = BARE = 'zojoji/summer-nano.png'
# The court is one level floor, 1.6 m under us: 1 bottom is 17 m.
HORIZON = 326.7
GREEN_SPRITES = ()
MIDDLES = {}
PARTS = {}
SPRITES = {}

# Shapes on the sheet, as a picture viewer shows them.
TOWER = [
    *((880, 118), (889, 118), (893, 268), (903, 280), (904, 345), (912, 498), (924, 500)),
    *((924, 530), (917, 546), (952, 752), (940, 768), (904, 786), (834, 786), (826, 700)),
    *((852, 540), (843, 526), (843, 500), (858, 498), (866, 345), (866, 280), (876, 268)),
]
GREAT_HALL = [
    *((447, 614), (470, 611), (534, 610), (551, 575), (550, 550), (570, 550), (572, 567)),
    *((772, 572), (774, 556), (793, 558), (792, 577), (812, 616), (850, 623), (881, 627)),
    *((881, 634), (846, 650), (818, 674), (816, 690), (842, 696), (909, 710), (908, 717)),
    *((880, 735), (840, 750), (840, 798), (892, 798), (897, 815), (896, 848), (440, 848)),
    *((440, 798), (502, 798), (502, 747), (436, 726), (422, 708), (422, 700), (450, 699)),
    *((522, 688), (522, 672), (470, 648), (447, 624)),
]
LEFT_HALL = [
    *((128, 788), (178, 772), (212, 764), (235, 720), (377, 720), (384, 748), (400, 772)),
    *((434, 790), (420, 797), (384, 800), (384, 828), (178, 828), (178, 802), (130, 794)),
]
RIGHT_HALL = [
    *(
        (886, 797),
        (906, 786),
        (930, 762),
        (952, 750),
        (1006, 726),
        (1012, 722),
        (1020, 731),
        (1116, 785),
        (1108, 794),
        (1096, 797),
    ),
    *((1096, 853), (934, 853), (934, 838), (904, 830), (898, 800)),
]
HOTEL = [(1238, 668), (1293, 652), (1537, 655), (1537, 850), (1238, 850)]
# What stands far behind: its outline and how far away it is.
FAR = [
    (
        [
            (938, 540),
            (950, 531),
            (964, 538),
            (978, 531),
            (988, 540),
            (994, 610),
            (994, 790),
            (936, 790),
        ],
        53,
    ),
    (
        [(1035, 643), (1047, 639), (1056, 640), (1067, 635), (1094, 638), (1094, 800), (1035, 800)],
        58,
    ),
    ([(1132, 696), (1151, 691), (1181, 693), (1181, 806), (1132, 806)], 57),
    ([(1186, 694), (1212, 687), (1240, 689), (1240, 806), (1186, 806)], 45),
]
POLES = [(501, 683, 507, 846), (842, 688, 849, 848)]
# The steps to the court, and the ones to the doors of the great hall.
STEPS = [(440, 899), (508, 838), (846, 838), (920, 899)]
UPPER_STEPS = [(536, 846), (582, 806), (748, 806), (775, 846)]
# The clipped bushes and hedges.
BUSHES = [
    [
        *((288, 890), (298, 872), (345, 868), (364, 878), (385, 864), (422, 866), (416, 850)),
        *((440, 836), (468, 826), (505, 836), (442, 896), (300, 900)),
    ],
    [
        *((862, 836), (890, 828), (925, 832), (965, 838), (1012, 850), (1034, 860), (1052, 882)),
        *((1048, 899), (990, 902), (918, 896), (880, 858)),
    ],
    [(1076, 848), (1092, 845), (1160, 868), (1183, 884), (1180, 896), (1164, 899), (1090, 860)],
]
PATH = [(1008, 852), (1078, 850), (1168, 901), (1062, 901)]
FAR_GRAVEL = [(1330, 871), (1537, 868), (1537, 897), (1480, 890)]
# The hedges around the lawn, and the row where they stand on it.
HEDGES = [(0, 824, 360, 848), (1094, 836, 1175, 852), (1232, 848, 1537, 871)]
HEDGE_FOOT = [(1093, 848), (1094, 852), (1230, 852), (1328, 870.5)]
# Lines where one thing ends before another one of its color (see find_fog_cuts in check_painting.py): the top step, a hedge and
# the foot of the right hall.
REAL_EDGES = {('row', 837), ('row', 846), ('row', 849)}
# The row where the court begins, and its slabs of stone in the middle. The rest is gravel.
COURT = 901
SLABS = [(508, 911), (838, 911), (908, 944), (436, 944)]
# The 2 weeping cherries, and the 3 round trees: the outline of the crown, the column and the width of the trunk, the row of its
# foot, and how far away it is.
CHERRIES = [
    (
        [
            *((296, 800), (297, 782), (302, 768), (312, 757), (326, 750), (342, 750), (350, 760)),
            *((356, 772), (352, 800), (354, 809), (318, 809), (314, 824), (304, 824), (302, 806)),
        ],
        *(333, 6, 832, 2.9),
    ),
    (
        [
            *((353, 806), (349, 780), (357, 764), (370, 755), (382, 744), (379, 734), (386, 724)),
            *((396, 718), (403, 718), (413, 726), (424, 731), (434, 726), (446, 730), (454, 742)),
            *((464, 758), (470, 778), (470, 800), (459, 808), (458, 826), (453, 844), (446, 832)),
            *((436, 857), (427, 857), (424, 822), (400, 814), (391, 818), (387, 830), (393, 847)),
            *((381, 853), (377, 866), (370, 850), (365, 862), (358, 850), (353, 844), (356, 826)),
        ],
        *(411, 12, 868, 2.2),
    ),
]
ROUND_TREES = [
    (
        [
            *((1173, 835), (1176, 821), (1184, 809), (1194, 804), (1208, 804), (1218, 810)),
            *((1225, 821), (1229, 835), (1228, 852), (1223, 863), (1215, 870), (1190, 869)),
            *((1177, 859), (1173, 845)),
        ],
        *(1202, 7, 892, 2.95),
    ),
    (
        [
            *((1361, 825), (1363, 800), (1371, 784), (1382, 773), (1398, 768), (1413, 771)),
            *((1421, 785), (1426, 800), (1434, 810), (1427, 835), (1429, 849), (1421, 858)),
            *((1406, 860), (1378, 858), (1373, 846), (1365, 841)),
        ],
        *(1399, 9, 889, 3),
    ),
    (
        [
            *((1417, 790), (1423, 774), (1436, 759), (1450, 751), (1464, 748), (1477, 755)),
            *((1491, 770), (1498, 790), (1505, 810), (1505, 822), (1498, 833), (1494, 846)),
            *((1480, 854), (1470, 860), (1436, 850), (1426, 848), (1415, 838), (1424, 820)),
            (1432, 808),
        ],
        *(1453, 12, 898, 2.5),
    ),
]
TREES = [*CHERRIES, *ROUND_TREES]
# Roofs, for the snow.
ROOFS = [
    [
        (447, 612),
        (534, 610),
        (552, 566),
        (792, 571),
        (812, 616),
        (881, 627),
        (878, 632),
        (450, 624),
    ],
    [(422, 700), (522, 688), (816, 690), (909, 710), (900, 719), (424, 710)],
    [
        (128, 788),
        (212, 764),
        (235, 720),
        (377, 720),
        (400, 772),
        (434, 790),
        (420, 797),
        (178, 800),
    ],
    [(886, 797), (1012, 722), (1022, 734), (975, 769), (1090, 769), (1116, 785), (1096, 791)],
]
__all__ = ['GREEN_SPRITES', 'MIDDLES', 'PAINTING', 'PARTS', 'SPRITES']


def fix_bare(p, _):
    return p.bare


def open_the_steel(p, tower):
    """The painter mixed the sky between the bars with the red of the steel. Where it is mostly sky, it is a gap."""
    steel = np.where(p.y[..., None] * p.unit + SHEET_TOP < 232, [225, 240, 245], [196, 84, 70])
    way = SKY - steel
    share = np.clip(((p.rgb - steel) * way).sum(-1) / (way**2).sum(-1), 0, 1)
    off = np.abs(p.rgb - steel - share[..., None] * way).max(-1)
    is_blue = p.rgb[..., 2] > p.rgb[..., 0] + 4
    deck = (p.y * p.unit + SHEET_TOP > 498) & (p.y * p.unit + SHEET_TOP < 534)
    gaps = tower & ~deck & is_blue & (share > 0.5) & (off < 60) & (p.light > 0.42)
    blue = tower & ~gaps & (p.rgb[..., 2] > p.rgb[..., 1] + 10) & (p.rgb[..., 0] > p.rgb[..., 1])
    # The blue goes out of a bar that has some.
    p.rgb[..., 2] = np.where(blue, np.minimum(p.rgb[..., 2], p.rgb[..., 1] * 1.04), p.rgb[..., 2])
    p.light = p.rgb @ GREY / 255
    return gaps


def get_lawn_away(row):
    """How far away the lawn beside the court is at a row of the sheet. It rises a bit toward the hedges."""
    return np.interp(row, [848, 900], [3.6, 2.15])


def get_box(outline):
    """The left, the top, the right and the bottom of an outline."""
    columns, rows = zip(*outline, strict=True)
    return min(columns), min(rows), max(columns), max(rows)


def find_trees(p, s):
    """The crowns and the trunks of the trees that lose their leaves: 2 masks, and how far away each tree is."""
    r, g, b = (p.rgb[..., i] for i in range(3))
    leafy = (g > r + 5) & (g > b + 12)
    # The dark leaves at the shade side too.
    leafy = clean(leafy | (widen(leafy, 3) & (p.light < 0.24) & (r < g + 12)), 3)
    crowns, trunks = np.zeros(p.shape, bool), np.zeros(p.shape, bool)
    away = np.zeros(p.shape)
    for outline, x, wide, foot, far in TREES:
        _, top, _, bottom = get_box(outline)
        crown = p.on_sheet(*outline)
        # Between the hanging twigs of a cherry, the sky, a wall and the lawn show.
        # Before a wall, the roof or the sky, every leaf is of this tree, also beside its outline.
        beside = widen(crown, 5) & leafy & (s.x < 1300 if x < 600 else s.x > 1300)
        beside &= np.where(s.x < 362, s.y < 824, s.y < 814) & ~s.box(464, 764, 480, 830)
        crown &= (leafy | (x > 600) | (s.y < 800)) & ~is_sky(p.rgb, 66)
        crown |= beside
        if x > 600:
            crown |= widen(crown, 4) & (p.light < 0.26) & (s.y > (top + bottom) / 2)
        trunk = (np.abs(s.x - x) < wide / 2 + 1) & (s.y > bottom - 0.42 * (bottom - top))
        # Under the crown, a dark green pixel is bark in the shade.
        trunk &= (s.y < foot) & (~leafy | (s.y > bottom)) & (p.light < 0.42)
        crowns |= crown & ~trunk
        trunks |= trunk
        away[crown | trunk] = far
    return crowns & ~trunks, trunks, away


def repeat(rgb, hidden, box, steps):
    """Fills the hidden pixels of a box from places beside it that show the same: each one so many columns away. steps: the first one
    that is not hidden there counts."""
    left, top, right, bottom = box
    rows = np.arange(top - SHEET_TOP, bottom - SHEET_TOP)
    for x in range(left, right):
        todo = hidden[rows, x].copy()
        for step in steps:
            source = x + step
            if not 0 <= source < rgb.shape[1]:
                continue
            good = todo & ~hidden[rows, source]
            rgb[rows[good], x] = rgb[rows[good], source]
            todo &= ~good


def paint_behind(p, s, hidden):
    """What stands behind the 5 trees, for the winter: the side hall goes on to its right end, and the hotel with its windows."""
    behind = get_layers(p, 0.62)
    # The hedge, the wall and the roof of the side hall. Its posts stand 29 pixels apart.
    repeat(behind, hidden, (297, 722, 378, 824), [-58, -87, -116, -145, -174])
    left, right = 372, 434
    columns = np.arange(left, right)
    mirrored = np.round(238 - (columns - left) * 105 / (right - left)).astype(int)
    rows = slice(711 - SHEET_TOP, 803 - SHEET_TOP)
    end = np.where(
        hidden[rows, left:right, None], behind[rows][:, mirrored], behind[rows, left:right]
    )
    behind[rows, left:right] = end
    # Under the eave and beside it: the dark evergreens with their round top, and the hedge before them.
    repeat(behind, hidden, (434, 766, 478, 824), [-330, -345])
    behind[hidden & s.box(433, 711, 478, 826) & (s.y < 767 + (s.x - 450) ** 2 / 22)] = [
        *SKY,
        60,
        2,
        0,
    ]
    repeat(behind, hidden, (378, 803, 434, 824), [-330, -345])
    # The left half of the light tree beside the great hall is its right half, turned over.
    rows, columns = np.nonzero(
        hidden & s.box(460, 767, 480, 801) & (s.y > 767 + (480 - s.x) ** 2 / 14)
    )
    behind[rows, columns] = behind[rows, 959 - columns]
    repeat(behind, hidden, (297, 824, 470, 848), [-116, -174, -232])
    repeat(behind, hidden, (350, 848, 470, 868), [-120, -160, -200])
    # The windows of the hotel stand 24.6 pixels apart.
    beside = [-49, -74, -98, -123, -148, -172, 49, 74]
    repeat(behind, hidden, (1360, 650, 1508, 826), beside)
    repeat(behind, hidden, (1360, 826, 1508, 872), [-38, -76, -114, -152])
    # The small round tree stands before the dark wood.
    repeat(behind, hidden, (1168, 800, 1234, 850), [-40, -62, 34])
    repeat(behind, hidden, (1164, 850, 1238, 868), [-20, -38, -56, -74, 24])
    repeat(behind, hidden, (1164, 868, 1238, 880), [60, 66, 72])
    done = [
        (297, 722, 446, 868),
        (434, 711, 470, 826),
        (1360, 650, 1508, 872),
        (1164, 800, 1238, 880),
    ]
    rest = hidden & ~s.boxes(*done)
    return fill_behind(behind, rest)


def describe(p):
    s = Sheet(p, HORIZON)
    hall = p.on_sheet(*GREAT_HALL)
    right_hall = p.on_sheet(*RIGHT_HALL)
    tower = p.on_sheet(*TOWER) & ~hall & ~right_hall & ~s.boxes(*POLES)
    sky = is_sky(p.rgb, 34) & (s.y < 800)
    r, g, b = (p.rgb[..., i] for i in range(3))
    green = (g > r + 5) & (g > b + 12)
    # The far towers are pale blue: their outline says what is sky.
    outlines = [(p.on_sheet(*shape), away) for shape, away in FAR]
    flat = is_sky(p.rgb, 12)
    far = np.any([own for own, _ in outlines], 0) & ~flat & ~tower & ~hall & ~right_hall
    near = hall | right_hall | p.on_sheet(*LEFT_HALL)
    sky = (sky | (s.box(930, 520, 1240, 790) & ~far & ~near & ~green & (b > r + 24))) & ~far
    sky &= ~(tower & ~flat & s.box(844, 498, 924, 530)) & ~(tower & (s.y > 172) & (s.y < 232))
    sky |= open_the_steel(p, tower)
    # The rim of the big cherry has much of the sky in it.
    sky |= s.box(345, 705, 475, 803) & ~near & is_sky(p.rgb, 66)
    crowns, trunks, tree_away = find_trees(p, s)
    # The leaves of the cherry before the sky.
    rim = s.box(380, 711, 466, 790) & ((s.x < 457) | (s.y < 766)) & ~near & ~sky & ~trunks
    rim &= p.rgb[..., 1] > p.rgb[..., 0] + 4
    crowns |= rim
    tree_away[rim] = CHERRIES[1][-1]
    trees = crowns | trunks
    sky &= ~trees
    # The rim of the 2 big round trees has much of the pale house in it: in blossom it would be a white line.
    # So it gets the leaves nearer to the trunk.
    pale = crowns & (s.x > 1300) & (p.rgb[..., 2] > 92)
    rows, columns = np.nonzero(pale)
    trunk = np.where(columns < 1424, 1399, 1453)
    rows, columns = rows[:, None], columns[:, None]
    steps = np.arange(4, 40)
    inner = np.round(columns + steps * np.sign(trunk[:, None] - columns)).astype(int)
    lower = np.minimum(rows + steps // 2, 820 - SHEET_TOP)
    lower = np.maximum(lower, rows)
    good = crowns[lower, inner] & ~pale[lower, inner]
    first = np.argmax(good, 1)
    every = np.arange(len(first))
    p.rgb[pale] = p.rgb[lower[every, first], inner[every, first]]
    p.light = p.rgb @ GREY / 255
    p.fix_edges(sky)

    ground = s.y > COURT
    p.set(np.ones(p.shape, bool), 'built')
    p.away[:] = 7.5
    p.lay_floor(ground, HORIZON)
    # The dark line where the court ends.
    p.away[(s.y > COURT - 3) & ~ground] = 2.1
    p.set(ground, 'path')
    p.set(ground & ((s.y < 911) | p.on_sheet(*SLABS)), 'cobbles')
    land = ~sky & ~ground
    plants = land & green
    p.set(land & (s.x < 505) & (s.y > 740), 'needle')
    p.set(land & (s.x > 830) & (s.y > 770), 'needle')

    lawn = land & (s.y > 847) & ((s.x < 440) | (s.x > 1094))
    p.set(lawn, 'grass')
    p.away[lawn] = get_lawn_away(s.y)[lawn]
    hedge_foot = s.at(HEDGE_FOOT)
    hedges = land & (s.boxes(*HEDGES)) & (s.y < hedge_foot)
    p.set(hedges, 'needle')
    p.away[hedges] = get_lawn_away(hedge_foot)[hedges]
    curb = land & s.box(1040, 850, 1100, COURT)
    p.away[curb] = get_lawn_away(s.y)[curb]
    for shape in BUSHES:
        own = p.on_sheet(*shape) & land
        p.set(own, 'needle')
        p.away[own] = np.interp(s.y, [830, 898], [3, 2.2])[own]
    for shape in (PATH, FAR_GRAVEL):
        own = p.on_sheet(*shape) & land & ~green
        p.set(own, 'path')
        p.away[own] = get_lawn_away(s.y)[own]

    houses = np.zeros(p.shape, bool)
    walls = [(p.on_sheet(*HOTEL), 14), (p.on_sheet(*LEFT_HALL), 7.1), (right_hall, 7.7)]
    for shape, away in [*outlines, *walls]:
        own = shape & land & ~plants & ~hall & ~tower
        # What stands nearer keeps its place.
        own &= ~(s.y > 846)
        p.set(own, 'built')
        p.away[own] = away
        houses |= own
    p.set(tower & land & ~green, 'built')
    p.away[tower & land & ~green] = 24
    steel = tower & land & ~green
    hall &= land & ~green
    p.set(hall, 'built')
    p.away[hall] = 5.8
    stairs = np.zeros(p.shape, bool)
    for shape, top, foot in ((STEPS, 3.05, 2.35), (UPPER_STEPS, 5.5, 3.1)):
        own = p.on_sheet(*shape) & land & ~green
        rows = [min(y for _, y in shape), max(y for _, y in shape)]
        p.set(own, 'built')
        p.away[own] = np.interp(s.y, rows, [top, foot])[own]
        stairs |= own
    poles = s.boxes(*POLES) & land & (p.light > 0.52)
    p.set(poles, 'built')
    p.away[poles] = 3.05
    p.set(crowns, 'leaf')
    p.set(trunks, 'bark')
    p.away[trees] = tree_away[trees]
    p.set(sky & ~crowns, 'sky')
    p.away[sky & ~crowns] = 60

    p.measure_mirror(ground, np.zeros(p.shape, bool), poles, HORIZON)
    cherries = crowns & (s.x < 600)
    # The hanging twigs of a cherry are looser, the farther down they are.
    p.sway[crowns] = 0.14
    p.sway[cherries] = np.interp(s.y, [716, 850], [0.12, 0.5])[cherries]
    p.turn[:] = 1
    p.turn[p.has('built', 'cobbles', 'path')] = 0
    set_falling(p, crowns, 4)
    lay_snow(p, s, hall | houses, steel, stairs, poles, ground)
    # At night the steel glows (see life.js of the view).
    p.turn[steel] = 1
    covered = trees | sky | ground | p.has('needle', 'grass') | (tower & ~steel)
    set_walls(p, s, WALLS, covered | poles | (hall & (s.x > 600)))
    draw_winter(p, s, crowns, trunks)


def draw_winter(p, s, crowns, trunks):
    # The bits of wall and lawn between the boughs of the big cherry go with it.
    gaps = s.box(384, 800, 446, 850) & ~trunks & ~crowns
    # The lawn right beside the lowest twigs has some of their green.
    gaps |= widen(crowns, 4) & s.box(350, 840, 470, 868) & ~trunks & ~crowns
    hidden = (widen(crowns, 4) | gaps) & ~trunks & (s.y < COURT)
    layers = paint_behind(p, s, hidden)
    behind, away, start, lights = layers[..., :3], *np.moveaxis(layers[..., 3:], 2, 0)
    # The dark rim of a crown goes with it, or it hangs in the air as a dotted line.
    rim = widen(crowns, 3) & ~crowns & ~trunks & ~p.has('sky') & (s.y > 800)
    gaps |= rim & (np.abs(p.rgb - behind).max(-1) > 24)
    own_away = p.away.copy()
    p.set(gaps, 'rock')
    p.turn[gaps] = 0.5
    twigs = draw_weeping_trees(
        p.shape,
        [
            (x, foot - SHEET_TOP, top - SHEET_TOP, (right - left) / 2, bottom - SHEET_TOP)
            for (left, top, right, bottom), x, foot in (
                (get_box(outline), x, foot) for outline, x, _, foot, _ in CHERRIES
            )
        ],
    )
    twigs *= draw_bare_trees(
        p.shape,
        [
            (x, foot - SHEET_TOP, foot - get_box(outline)[1])
            for outline, x, _, foot, _ in ROUND_TREES
        ],
        finest=0.17,
        # As thick as their painted trunks.
        wide=0.15,
        uneven=0.12,
    )
    bare = behind * twigs + BARK * (1 - twigs)
    # Where the sky stands behind the crown, it shows between the twigs.
    over_sky = crowns & is_sky(behind, 34)
    p.set(over_sky & (twigs[..., 0] > 0.8), 'crown')
    # The rest stands before a house or a hedge: from the fall on that shows between the boughs, as far away as it is.
    before = crowns & ~over_sky
    p.set(before, 'near_leaf')
    # A bough hangs from its tree: the dark ends of loose twigs would float in the fog.
    is_bough = trunks.copy()
    for _ in range(100):
        is_bough = widen(is_bough, 1) & (trunks | (crowns & (twigs[..., 0] < 0.45)))
    is_bough &= crowns & (twigs[..., 0] < 0.3)
    p.away[before | gaps] = np.where(is_bough, own_away, away)[before | gaps]
    p.boughs = is_bough
    bare = np.where(over_sky[..., None], BARK + 40 * twigs, bare)
    p.bare = np.where((crowns | gaps)[..., None], bare, p.rgb)
    # The painted trunk gets the brown of the boughs that grow out of it.
    p.bare = np.where(trunks[..., None], BARK * (0.7 + 1.2 * p.light[..., None]), p.bare)
    p.turn[trunks] = 0.97
    frost_trees(p, crowns, 1, p.bare)
    # Between the twigs, what stands behind them gets its own snow.
    open_behind = (before & (twigs[..., 0] > 0.8)) | gaps
    kinds = np.where(gaps, SNOW_START['rock'], SNOW_START['near_leaf'])
    p.snow_late[open_behind] = (start - kinds)[open_behind]
    light_behind(p, lights, before & (twigs[..., 0] > 0.8))


def lay_snow(p, s, houses, steel, stairs, poles, ground):
    """Snow lies on the roofs, the treads and the hedges, and not on a wall."""
    own = p.has('built')
    keep_snow_off(p, houses & own & ~stairs, 2)
    for roof in ROOFS:
        p.snow_late[houses & p.on_sheet(*roof) & own & (p.light < 0.62)] = -0.25
    p.snow_late[steel | poles] = 2
    p.snow_late[stairs] = np.where(p.light > 0.5, -0.15, 1)[stairs]
    # The dark border between the hedge and the gravel lies as deep in the snow as the lawn.
    p.snow_late[s.box(1330, 870, 1537, 879) & p.has('grass', 'path', 'needle')] = -0.6
