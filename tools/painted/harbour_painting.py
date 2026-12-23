"""The harbour with the red ship: what each part of the painting is, and where its sprites lie (see make-whole.py)."""

import numpy as np

from whole_painting import MIRROR_UNITS, clean, get_floor_away, widen

PAINTING = 'harbour.png'
BARE = None
# The edges of the quay meet on this row, behind the trees of the far shore.
HORIZON = 219
GREEN_SPRITES = ()


PARTS = {}
MIDDLES = {}
THINGS = 'harbour-things.png'
# At its size 1, an adult is 60 units tall, a cat fits to that, and a boat is as big as at its place.
SPRITES = {
    'dinghy': (THINGS, (110, 45, 745, 400), 5.8, 1.2),
    'tug': (THINGS, (805, 40, 1490, 370), 7.9),
    'ferry': (THINGS, (50, 470, 555, 695), 5.2),
    'sail': (THINGS, (590, 400, 935, 698), 5.7),
    'crate': (THINGS, (1025, 430, 1195, 715), 9.7),
    'hook': (THINGS, (1340, 485, 1420, 630), 9.7),
}

# Shapes on the sheet, as a picture viewer shows them.
FLOOR = [
    *((0, 742), (240, 693), (347, 691), (347, 640), (568, 636), (743, 707), (830, 742)),
    *((1140, 857), (1455, 945), (0, 945)),
]
# A lamp: its post from top to bottom, and the box of its head.
LAMPS = [
    (
        [(127, 195), (150, 195), (150, 625), (160, 690), (172, 760), (172, 800), (109, 800)]
        + [(109, 760), (118, 690), (122, 625)],
        [(127, 190), (263, 190), (263, 357), (151, 357), (127, 260)],
        [(181, 277), (247, 277), (238, 335), (190, 335)],
        799,
    ),
    (
        [(355, 430), (367, 430), (367, 610), (372, 655), (379, 670), (379, 699), (345, 699)]
        + [(345, 670), (350, 655), (355, 610)],
        [(348, 416), (424, 416), (424, 502), (348, 502)],
        [(383, 459), (415, 459), (410, 489), (389, 489)],
        698,
    ),
    (
        [(436, 512), (445, 512), (445, 612), (449, 640), (451, 660), (431, 660), (433, 640)]
        + [(436, 612)],
        [(433, 508), (474, 508), (474, 554), (433, 554)],
        [(453, 533), (471, 533), (468, 549), (456, 549)],
        659,
    ),
]
BOLLARDS = [
    (
        [(696, 664), (705, 658), (732, 658), (741, 666), (734, 677), (734, 698), (743, 702)]
        + [(743, 713), (696, 713), (696, 700), (704, 697), (704, 676)],
        713,
    ),
    (
        [(816, 700), (832, 689), (878, 689), (893, 700), (884, 718), (880, 742), (898, 754)]
        + [(898, 776), (815, 776), (815, 754), (830, 742), (828, 718)],
        776,
    ),
    (
        [(1177, 725), (1177, 710), (1193, 699), (1237, 692), (1294, 699), (1315, 715)]
        + [(1313, 737), (1295, 748), (1307, 800), (1305, 838), (1296, 868), (1332, 878)]
        + [(1345, 898), (1345, 920), (1253, 936), (1154, 911), (1154, 885), (1168, 868)]
        + [(1195, 885), (1200, 838), (1189, 830), (1189, 785), (1203, 780), (1191, 745)],
        935,
    ),
]
# The line where the ship lies in the water.
WATER_LINE = [(820, 700), (965, 706), (1180, 737), (1330, 757), (1536, 788)]
# The row and the column of its bow, from top to bottom.
BOW = [(400, 830), (470, 860), (540, 883), (600, 908), (628, 921), (680, 947), (706, 964)]
HULL = [
    *((833, 400), (862, 380), (900, 310), (960, 240), (1050, 170), (1150, 115), (1240, 78)),
    *((1536, 78), (1536, 790), (1180, 740), (965, 708), (915, 600)),
]
ROOFS = [
    [(0, 222), (60, 262), (306, 482), (300, 492), (0, 322)],
    [(278, 514), (342, 556), (340, 566), (278, 544)],
]
WINDOWS = [
    [(26, 603), (26, 500), (36, 481), (48, 477), (60, 483), (67, 500), (67, 603)],
    [(191, 608), (191, 532), (202, 518), (212, 532), (212, 608)],
    [(279, 574), (299, 574), (299, 606), (279, 606)],
    [(309, 578), (321, 578), (321, 612), (309, 612)],
    [(850, 215), (980, 215), (980, 252), (850, 252)],
    [(870, 295), (912, 295), (912, 328), (870, 328)],
]
# The 3 ropes of the ship: where each one is tied to its bollard and where it leaves the hull. The last one leaves it outside
# of the picture.
ROPES = [((746, 681), (931, 504)), ((883, 699), (1090, 406)), ((1307, 745), (1690, 170))]
TOP = 78
# The first one is as thin as the far quay behind it, and has its colors: its middle, and how many rows it has over and under it.
FAR_ROPE = [
    (733, 688),
    (744, 682),
    (794, 647),
    (815, 630),
    (840, 606),
    (850, 597),
    (870, 576),
    (890, 553),
]
FAR_ROPE_ROWS = 5.5

CRANE = [(462, 380), (650, 306), (674, 316), (570, 470), (570, 642), (462, 642)]


def get_rope_share(x, y):
    """How far up the nearest rope a pixel lies, from 0 (at its bollard) to 1 (at the ship)."""
    nearest, share = np.full(x.shape, np.inf), np.zeros(x.shape)
    for (left, foot), (right, top) in ROPES:
        long = (right - left) ** 2 + (top - foot) ** 2
        along = np.clip(((x - left) * (right - left) + (y - foot) * (top - foot)) / long, 0, 1)
        off = np.hypot(x - left - along * (right - left), y - foot - along * (top - foot))
        share = np.where(off < nearest, along, share)
        nearest = np.minimum(nearest, off)
    return share


def describe(p):
    r, g, b = (p.rgb[..., i] for i in range(3))
    unit = p.unit
    sheet_x, sheet_y = p.x * unit, p.y * unit + TOP
    blue = np.median(p.rgb[10:200, 500:760], (0, 1))
    heads = [p.on_sheet(*head) for _, head, _, _ in LAMPS]
    glass = np.any([p.on_sheet(*shape) for _, _, shape, _ in LAMPS], 0) & (b > r + 8)
    sky = (np.abs(p.rgb - blue).max(-1) < 30) & (sheet_y < 622) & ~glass
    # Steel is dark: what is light between its bars is the sky.
    sky |= p.on_sheet(*CRANE) & (sheet_y < 617) & (p.light > 0.52) & (b > r + 8)
    floor = p.on_sheet(*FLOOR)
    greens = p.greens
    # What stands on the quay, with the row of its foot.
    things = [
        (p.on_sheet(*post) | (head & ~sky), foot)
        for (post, _, _, foot), head in zip(LAMPS, heads, strict=True)
    ]
    wood = (r > b + 22) | (p.light < 0.24)
    things.append((p.on_sheet((29, 662), (90, 662), (118, 700), (118, 742), (29, 742)) & wood, 738))
    things.append((p.on_sheet((235, 606), (348, 606), (348, 694), (235, 694)) & ~greens, 693))
    # The painted water around a bollard is no part of it.
    things += [(p.on_sheet(*shape) & ~(b > r + 24), foot) for shape, foot in BOLLARDS]
    standing = np.any([mask for mask, _ in things], 0)
    rope = (r > 140) & (g > 128) & (b > 88) & (r > b + 14) & (r < g + 34)
    rope &= p.on_sheet((735, 700), (735, 660), (930, 490), (1536, 310), (1536, 460), (1330, 760))
    rope = clean(rope | (rope & standing), 3)
    bow = np.interp(sheet_y, *zip(*BOW, strict=True))
    behind = (sheet_y > 400) & (sheet_x < bow)
    # Left of the bow the first rope lies before the trees, the far quay and the water. The second one starts lower.
    before_quay = behind & (sheet_x > 732) & (sheet_x < 890)
    off = np.abs(sheet_y - np.interp(sheet_x, *zip(*FAR_ROPE, strict=True)))
    far_rope = before_quay & (off < FAR_ROPE_ROWS) & (r > b + 6) & (r > g - 6)
    far_quay = behind & (sheet_x > 744) & (sheet_y < 630)
    rope = (rope & ~far_quay) | (clean(far_rope, 3) & ~sky & ~standing)
    ship = (sheet_x > 805) & (sheet_y < np.interp(sheet_x, *zip(*WATER_LINE, strict=True)))
    ship &= ~sky & ~behind & ~rope & ~((b > r + 24) & (sheet_y > 626))
    water = (b > r + 24) & (g > r + 6) & (sheet_y > 626) & ~floor & ~ship & ~standing & ~rope
    water = clean(water, 3) & ~standing & ~rope
    # Single pixels between 2 parts go to the water or to the quay.
    edge = p.on_sheet((568, 627), (1536, 627), (1536, 945), (568, 945))
    edge &= ~(floor | water | ship | standing | rope)
    curb = np.interp(sheet_x, [568, 743, 830, 1140, 1455], [636, 707, 742, 857, 945])
    floor = floor | (edge & (sheet_y > curb - 3) & (sheet_y < curb + 40))
    water |= edge & ~floor
    crane = p.on_sheet(*CRANE)
    crane &= ~sky & ~greens & (((sheet_y < 617) & (p.light < 0.5)) | (sheet_y > 627))
    shore = (sheet_y > 540) & (sheet_x > 330) & (sheet_x < 940) & ~ship & ~sky & ~water & ~floor
    shore &= ~crane & ~standing & ~rope

    p.fix_edges(sky)
    p.set(np.ones(p.shape, bool), 'rock')
    p.set(floor, 'cobbles')
    p.set(floor & greens, 'grass')
    p.set(shore & greens, 'leaf')
    roofs = np.any([p.on_sheet(*shape) for shape in ROOFS], 0)
    p.set(roofs, 'built')
    p.snow_late[roofs] = -0.4
    p.set(ship | rope | standing | crane, 'built')
    hull = ship & (p.on_sheet(*HULL) | (sheet_y > 400))
    # Snow does not stay on steel that leans over.
    p.snow_late[hull] = 1
    p.snow_late[rope] = -0.2
    # The 2 far ropes are too thin to mirror in the water: the shader knows them, and the steel next to them, by this kind.
    thin = widen(rope, 2) & (rope | ship) & (sheet_x < 1180) & ~standing
    p.set(thin, 'bark')
    p.snow_late[thin] = -0.35
    p.snow_late[p.on_sheet((1177, 690), (1316, 690), (1316, 718), (1177, 718)) & standing] = -0.6
    p.set(water, 'water')
    p.set(sky, 'sky')
    windows = np.any([p.on_sheet(*shape) for shape in WINDOWS], 0) & (b > r + 14) & (p.light < 0.42)
    p.set((windows | glass) & ~sky, 'window')

    # How far away it all is.
    def get_away(row):
        return get_floor_away((row - TOP) / unit, HORIZON)

    p.away[:] = 30
    wall = (sheet_x < 347) & ~sky & ~floor
    p.away[wall] = get_away(np.interp(sheet_x, [0, 240, 347], [742, 693, 660]))[wall]
    p.lay_floor(floor | water, HORIZON)
    p.away[ship] = get_away(np.interp(sheet_x, *zip(*WATER_LINE, strict=True)))[ship]
    p.away[ship & ~hull] = 5
    p.away[crane] = get_away(640)
    p.away[shore] = 30
    for x, near, far in ((735, 713, 3.4), (880, 776, 3), (1190, 935, 1.9)):
        part = rope & (sheet_x > x)
        p.away[part] = np.interp(sheet_x, [x, x + 200], [float(get_away(near)), far])[part]
    for mask, foot in things:
        p.away[mask & ~sky] = get_away(foot)
    keel = np.interp(sheet_x, *zip(*WATER_LINE, strict=True))
    p.measure_mirror(
        floor | (floor & greens), water, widen(rope | (standing & (sheet_x > 690)), 3), HORIZON
    )
    # The first rope hides a part of the foot of the far quay.
    before_shore = water & (sheet_x > 744) & (sheet_x < 860)
    p.sway[before_shore] = np.clip((sheet_y - 627)[before_shore] / unit / MIRROR_UNITS, 0, 1)
    # A rope hides a part of the line where the ship lies in the water.
    beside = water & (sheet_x > 965)
    p.sway[beside] = np.clip((sheet_y - keel)[beside] / unit / MIRROR_UNITS, 0, 1)
    # The ship floats, and takes its ropes along: how much of its way each part goes.
    # Its dark outline goes with it, or a thin line would stay where it was.
    outline = (
        widen(ship, 6)
        & ~greens
        & ~(ship | sky | floor | water | standing | rope | (shore & (p.light > 0.3)))
    )
    p.set(outline, 'built')
    p.away[outline] = get_away(np.interp(sheet_x, *zip(*WATER_LINE, strict=True)))[outline]
    p.sway[ship | outline] = 1
    p.sway[rope & ~standing] = get_rope_share(sheet_x, sheet_y)[rope & ~standing]
