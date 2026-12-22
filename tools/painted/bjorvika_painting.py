"""Oslo from the quay Revierkaia: the Opera over the still water of Bjørvika, with the library, the Barcode and the Munch
museum (see make-whole.py). It has so few trees that code takes their leaves."""

import numpy as np

from bjorvika_windows import WALLS
from city_masks import Sheet, find_windows, frost_trees, is_sky, set_falling
from city_windows import (
    ALWAYS,
    DARK,
    HALL,
    OFFICE,
    light_up,
    set_dots,
    set_glow,
    set_holes,
    set_walls,
)
from oslo_pieces import GREEN_SPRITES, MIDDLES, pick
from whole_painting import blur, clean

PAINTING = 'bjorvika.png'
BARE = None
# The water is one level floor, 6 m under us: 1 bottom is 20 m.
HORIZON = 200.8
PARTS = {}
SPRITES = pick('sail', 'oldSail', 'motorboat')
__all__ = ['BARE', 'GREEN_SPRITES', 'HORIZON', 'MIDDLES', 'PAINTING', 'PARTS', 'SPRITES']

# Shapes on the sheet, as a picture viewer shows them.
SHORE = [(0, 617), (248, 618), (250, 620.5), (1103, 620.5), (1104, 616.5), (1536, 616.5)]
QUAY = [(0, 846), (400, 860), (800, 873), (1200, 884), (1320, 887), (1536, 890)]
BOLLARD = [
    *((1308, 922), (1310, 890), (1342, 888), (1330, 850), (1336, 832), (1372, 828), (1406, 840)),
    *((1404, 860), (1392, 888), (1424, 890), (1426, 920)),
]
SHE_LIES = [
    *((945, 625), (962, 602), (985, 605), (1003, 584), (1013, 591), (1062, 550), (1049, 598)),
    *((1060, 625),),
]
# The floating saunas at the left.
SAUNAS = (110, 600, 238, 620)
OPERA = [
    *((248, 621), (290, 601), (330, 590), (480, 592), (487, 547), (664, 547), (664, 519)),
    *((778, 519), (778, 546), (845, 547), (872, 552), (1104, 552), (1104, 621)),
]
# Its glass: the high hall over the slanted roof, and the long one under it. The ceiling of both is their upper edge.
HIGH_HALL = [(486, 555), (846, 555), (612, 590), (508, 607), (476, 608)]
LONG_HALL = [(558, 612.5), (869, 557.5), (869, 612.5)]
LONG_CEILING = [(558, 612.5), (869, 557.5)]
LIBRARY = [
    (341, 487),
    (515, 483),
    (549, 487),
    (549, 548),
    (480, 592),
    (360, 592),
    (360, 530),
    (341, 530),
]
MUSEUM = [
    *((1313, 416), (1523, 416), (1523, 606), (1176, 606), (1174, 578), (1184, 572), (1229, 572)),
    *((1229, 560), (1313, 560)),
]
MUSEUM_TOP = (1316, 424, 1522, 459)
MUSEUM_HALL = (1183, 590, 1468, 604)
# The Plaza hotel and the post tower: the sky mirrors in their glass.
GLASS_TOWERS = [
    *((92, 390), (109, 389), (109, 376), (148, 375), (148, 367), (206, 366)),
    *((206, 562), (92, 562)),
]
# What stands behind: left, top, right, how far away.
TOWERS = [
    *((90, 360, 207, 40), (592, 500, 666, 32), (708, 462, 780, 36), (780, 454, 820, 37)),
    *((824, 466, 878, 38), (880, 456, 930, 39), (934, 474, 990, 40), (990, 468, 1024, 41)),
    *((1026, 474, 1086, 42), (1086, 488, 1146, 44)),
]


def describe(p):
    s = Sheet(p, HORIZON)
    r, g, b = (p.rgb[..., i] for i in range(3))
    green = (g > r + 10) & (g > b + 14)
    mirrors_sky = p.on_sheet(*GLASS_TOWERS) | s.boxes((1314, 416, 1524, 462), (780, 456, 820, 552))
    sky = is_sky(p.rgb) & (s.y < 560) & ~mirrors_sky & ~p.on_sheet(*LIBRARY)
    p.is_high = np.zeros(p.shape, bool)
    paving = s.y > s.at(QUAY)
    bollard = p.on_sheet(*BOLLARD) & ((p.light < 0.36) | (s.y < s.at(QUAY)))
    bollard = clean(bollard & (np.abs(r - b) < 60), 5)
    she_lies = p.on_sheet(*SHE_LIES)
    saunas = s.box(*SAUNAS) & ((r > b + 6) | (p.light < 0.3)) & ~green
    water = (s.y > s.at(SHORE)) & ~paving & ~bollard & ~she_lies & ~saunas
    p.fix_edges(sky)

    p.set(np.ones(p.shape, bool), 'built')
    p.set(paving, 'cobbles')
    p.set(water, 'water')
    p.away[:] = 30
    p.lay_floor(paving | water, HORIZON)
    # The timber edge of the quay.
    p.set(paving & (s.y < s.at(QUAY) + 13), 'built')
    land = ~sky & ~water & ~paving & ~bollard & ~she_lies & ~saunas
    p.away[land & (s.y > 600)] = 18.5
    opera = p.on_sheet(*OPERA) & land
    library = p.on_sheet(*LIBRARY) & land & ~opera
    museum = p.on_sheet(*MUSEUM) & land & ~green
    towers = s.boxes(*[(left, top, right, 562) for left, top, right, _ in TOWERS]) & land
    towers &= ~opera & ~(green & (s.y > 556))
    for left, top, right, away in TOWERS:
        p.away[towers & s.box(left, top, right, 562)] = away
    hills = land & ~opera & ~library & ~museum & ~towers & (s.y < 582)
    # The yellow house at the station and the old houses stand before them.
    hills &= ~((s.box(208, 520, 362, 600) | s.box(-1, 550, 210, 600)) & ~clean(green, 5))
    p.away[hills] = 56
    p.set(hills, 'needle')
    p.away[opera] = 17.5
    p.away[library] = 25
    p.away[museum] = 19.5
    trees = clean(land & green & ~opera & ~library & (s.y > 566) & ~s.box(1140, 540, 1160, 582), 3)
    hills &= ~trees
    p.set(trees, 'leaf')
    p.away[trees] = np.where(s.x > 900, 18.6, 24)[trees]
    p.set(bollard, 'built')
    p.away[bollard] = float(s.foot(918))
    p.set(she_lies | saunas, 'built')
    p.away[she_lies] = float(s.foot(625))
    p.away[saunas] = float(s.foot(619))

    dark = find_windows(p, towers)
    p.set(dark, 'window')
    p.snow_late[dark] = 2
    p.set(sky, 'sky')
    p.away[sky] = 60

    p.measure_mirror(paving, water, bollard, HORIZON)
    p.sway[trees] = 0.12
    p.turn[~p.has('water')] = 1
    p.turn[p.has('built', 'cobbles')] = 0
    set_falling(p, trees, 4)
    p.snow_late[opera & ~p.has('window')] = -0.12
    p.snow_late[museum & ~p.has('window')] = 0.3
    p.snow_late[she_lies] = 0.25
    p.snow_late[bollard] = 0.1
    frost_trees(p, hills, 1)
    # Light from below at night: soft and cool on the marble of the Opera, weaker on the museum and the library.
    p.turn[opera & p.has('built')] = 0.4
    p.turn[(museum | library) & p.has('built')] = 0.14
    p.sway[dark] = DARK / 255
    light_city(p, s, trees | hills | she_lies, opera, library, museum)


def light_city(p, s, hidden, opera, library, museum):
    """Every light at night, from the list of the houses (see bjorvika_windows.py)."""
    covered = hidden | p.has('sky', 'water') | (opera & (s.x < 880))
    set_walls(p, s, WALLS, covered)
    set_holes(p, s.box(830, 470, 875, 551) & ~opera, p.light < 0.5, OFFICE, 11)
    # The library is one big open hall behind white fins.
    light_up(p, clean(library & (p.light < 0.5), 3), HALL, 0.5, 0.5, 0.62)
    panes = p.light > blur(p.light, 2) - 0.03
    light_up(p, s.box(*MUSEUM_TOP) & museum & panes, HALL, 0.5, 0.6, 0.42)
    light_up(p, s.box(*MUSEUM_HALL) & museum & (p.light < 0.5), HALL, 0.5, 0.5, 0.8)
    set_dots(p, s, [(118.5, 610), (150, 610), (183, 610), (216, 610)], ALWAYS, 5, 0.2, 0.7)
    light_opera(p, s)


def light_opera(p, s):
    """The 2 halls of the Opera as one looks into them: a wall of warm wood that is brighter in the middle and at the
    bottom, balconies with a line of light, white columns, and a bright ceiling along the roof. The frames stay dark."""
    high, long_ = p.on_sheet(*HIGH_HALL), p.on_sheet(*LONG_HALL)
    halls = high | long_
    frames = p.light < blur(p.light, 1.4) - 0.035
    ceiling = np.where(high, s.y - 555, s.y - s.at(LONG_CEILING))
    # The wood: lamps at its foot shine up, one beside the other.
    middle = np.where(high, 1 - np.abs(s.x - 640) / 260, 1 - np.abs(s.x - 780) / 260)
    foot = np.where(high, np.clip((s.y - 560) / 40, 0, 1), np.clip((s.y - 570) / 42, 0, 1))
    lamps = 0.5 + 0.5 * np.cos((s.x - 480) * 2 * np.pi / 15)
    strength = 0.3 + 0.24 * np.clip(middle, 0, 1) + 0.16 * foot + 0.13 * lamps * foot
    hue = np.full(p.shape, 0.08)
    # The end of the high hall is all glass: one sees the cool light of its other side.
    end = high & (s.x < 524)
    strength[end], hue[end] = 0.42, 0.72
    balcony = np.zeros(p.shape, bool)
    for left, right, row in (
        (532, 742, 567),
        (540, 690, 578),
        (548, 640, 589),
        (712, 866, 584),
        (660, 866, 597),
    ):
        balcony |= s.box(left, row, right, row + 2)
    strength[balcony], hue[balcony] = 1, 0.2
    near_roof = (ceiling < 5.5) & ~end
    strength[near_roof], hue[near_roof] = 0.96, 0.52
    floor = long_ & (s.y > 606)
    strength[floor], hue[floor] = 0.9, 0.45
    columns = high & (p.light > 0.6)
    for foot_x in (632, 676, 722, 770, 818, 850):
        columns |= long_ & (np.abs(s.x - foot_x - (612 - s.y) * 0.2) < 1.7) & (ceiling > 3)
    strength[columns], hue[columns] = 1, 0.6
    light_up(p, halls, HALL, 0.5, 0.1, 0.5)
    set_glow(p, halls, hue, np.where(frames & ~columns, 0.12, strength))
