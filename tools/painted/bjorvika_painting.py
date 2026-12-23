"""Oslo from the quay Revierkaia: the Opera over the still water of Bjørvika, with the library, the Barcode and the Munch
museum (see make-whole.py). It has few trees, so code draws the bare ones."""

import numpy as np

from bare_trees import BARK, draw_bare_trees, fill_behind
from bjorvika_windows import WALLS
from city_masks import Sheet, find_windows, frost_trees, is_sky, keep_snow_off, set_falling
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
from far_lamps import set_far_lamps
from oslo_pieces import GREEN_SPRITES, MIDDLES, pick
from paint_over import copy_over
from painted_pieces import GREY
from whole_painting import SHEET_TOP, blur, clean, widen

PAINTING = BARE = 'bjorvika.png'
# The water is one level floor, 6 m under us: 1 bottom is 20 m.
HORIZON = 200.8
PARTS = {}
SPRITES = pick('sail', 'oldSail', 'motorboat')
__all__ = [
    'BARE',
    'GREEN_SPRITES',
    'HORIZON',
    'MIDDLES',
    'PAINTING',
    'PARTS',
    'SPRITES',
    'fix_bare',
]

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
# The round wall of oak in the halls: its middle and half its width. The rows of its balconies.
OAK_WALL = 676, 168
BALCONIES = [566, 577, 588, 599]
# The upright frames of the glass: the first one, and the step to the next.
HALL_FRAMES = 550, 10.42
# The floors of the library: left, top, right, bottom.
LIBRARY_FLOORS = [
    *((341, 488.5, 550, 508.5), (341, 510, 550, 527), (461, 531, 550, 548.5), (461, 550, 550, 566)),
    (461, 568.5, 550, 583),
]
LIBRARY_ENTRANCE = [
    *((361, 532.5, 461, 548.5), (361, 550, 461, 566), (361, 568.5, 461, 583), (361, 585, 500, 592)),
]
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
MUSEUM_TOP = [(1316, 425, 1522, 434), (1316, 435, 1522, 446), (1316, 447, 1522, 458)]
MUSEUM_HALL = [(1183, 590, 1468, 604)]
# The Plaza hotel and the post tower: the sky mirrors in their glass.
GLASS_TOWERS = [
    *((92, 390), (109, 389), (109, 376), (148, 375), (148, 368), (203, 368)),
    *((203, 562), (92, 562)),
]
# The hill between the last house and the museum: its columns, and the row of the picture where it ends at both.
HILL = 1143, 1313
HILL_ROWS = 461, 452
# Where nothing stands before its wood.
WOOD = 1192, 1305
# The office wing of the Opera: a part of its second row of windows was a smear of letters, and there were more on the wall.
OFFICE_WING = [
    *(
        (880, 578, 914, 588, 880, 563),
        (880, 571, 904, 577, 904, 571),
        (880, 602, 901, 608, 922, 602),
        (901, 602, 922, 608, 922, 602),
    ),
]
# The trees: the column of the trunk, the row of the foot, and how high they are.
TREES = [
    *((8, 606, 29), (35, 606, 34), (56, 604, 16), (80, 607, 27), (102, 607, 26), (112, 602, 14)),
    *(
        (133, 603, 25),
        (152, 602, 19),
        (212, 604, 20),
        (242, 604, 14),
        (262, 604, 19),
        (281, 603, 17),
    ),
    *((1111, 599, 35), (1129, 600, 33), (1145, 598, 15), (1166, 600, 42), (1371, 607, 30)),
    *((1410, 606, 22), (1471, 607, 29), (1507, 607, 31), (1529, 607, 29)),
]
# What the trees at the old houses hide: left, top, right, bottom of the storey (or the wood) that goes on below, and where it ends.
STOREYS = [(0, 548, 7, 560, 600), (7, 567, 132, 576.5, 595), (133, 578, 208, 589, 600)]
# The old houses: their roofs and their walls. The gable has no snow either.
OLD_ROOFS = [(7, 552, 132, 566), (133, 560, 208, 577)]
OLD_WALLS = [(7, 566, 132, 605), (133, 577, 208, 605), (11, 556, 22, 566)]
# What stands behind: left, top, right, how far away.
TOWERS = [
    *((90, 360, 207, 40), (592, 500, 666, 32), (708, 462, 780, 36), (780, 454, 820, 37)),
    *((824, 466, 878, 38), (880, 456, 930, 39), (934, 474, 990, 40), (990, 468, 1024, 41)),
    *((1026, 474, 1086, 42), (1086, 488, 1146, 44)),
]


def add_storeys(behind, hidden):
    """The old houses go on behind their trees with the same windows below each other."""
    for left, top, right, bottom, end in STOREYS:
        first, last = round(top - SHEET_TOP), round(end - SHEET_TOP)
        for row in range(first, last):
            source = first + int((row - first) % (bottom - top))
            columns = slice(left, right)
            behind[row, columns] = np.where(
                hidden[row, columns, None], behind[source, columns], behind[row, columns]
            )
    return behind


def fix_bare(p, _):
    return p.bare


def raise_hill(p, s):
    """The wooded hill of Ekeberg stands about half as high as the museum beside it. The painted one is lower, so its wood goes on
    behind it, farther away and paler."""
    left, right = HILL
    sky = is_sky(p.rgb)
    painted = p.rgb.copy()
    tall = 20

    def get_source(column, belt):
        return WOOD[0] + (column + 61 * belt) % (WOOD[1] - WOOD[0])

    for column in range(left, right):
        top = np.argmax(~sky[:, column])
        height = round(np.interp(column, [left, right], [2, 34]))
        # The new ridge has the bumps of the painted one, from another part of it.
        ridge = get_source(column, 1)
        bump = np.argmax(~sky[:, ridge]) - round(np.interp(ridge, [left, right], HILL_ROWS))
        # The painted hill has a pale line along its top: the new wood covers it.
        first, last = top - height + bump, top + 7
        for row in range(first, last):
            # Each belt of trees comes from another part of the painted wood, so nobody sees the same crowns twice.
            belt, up = divmod(last - 1 - row, tall)
            source = get_source(column, belt)
            color = painted[np.argmax(~sky[:, source]) + 5 + tall - 1 - up, source]
            air = 0.24 * (last - row) / (last - first)
            p.rgb[row, column] = color + (np.array([128, 176, 200]) - color) * air
    p.light = p.rgb @ GREY / 255


def describe(p):
    s = Sheet(p, HORIZON)
    copy_over(p.rgb, OFFICE_WING)
    raise_hill(p, s)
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
    # The dark parts of a crown and its trunk belong to it too.
    for x, foot, high in TREES:
        crown = np.hypot((s.x - x) / 0.46, (s.y - foot + 0.6 * high) / 0.48) < high
        trunk = (np.abs(s.x - x) < 2.5) & (s.y < foot) & (s.y > foot - 0.4 * high)
        trees |= land & ~opera & ((crown & (g > b + 6)) | trunk)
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
    twigs = draw_bare_trees(p.shape, [(x, foot - SHEET_TOP, high) for x, foot, high in TREES])
    hidden = widen(trees, 2) & land
    p.bare = add_storeys(fill_behind(p.rgb, hidden), hidden) * twigs + BARK * (1 - twigs)
    p.bare = np.where(trees[..., None], p.bare, p.rgb)
    frost_trees(p, trees, 1, p.bare)
    # The wall behind the twigs gets none.
    p.snow_late[trees & (twigs[..., 0] > 0.85) & (s.y < 597)] = 2
    p.snow_late[opera & ~p.has('window')] = -0.12
    walls = museum | library | towers | (land & s.box(208, 520, 362, 600))
    keep_snow_off(p, walls & ~trees & ~hills, 3)
    old = land & ~trees & ~hills
    p.snow_late[old & s.boxes(*OLD_ROOFS) & (p.light > 0.3)] = -0.2
    # Snow lies on the quay and on the roofs of the saunas, not on their fronts.
    p.snow_late[old & s.boxes(*OLD_WALLS)] = 2
    p.snow_late[(old | saunas) & (s.y > 609) & ~opera] = 2
    p.snow_late[museum & s.box(1176, 556, 1316, 566)] = -0.3
    p.snow_late[she_lies] = 0.7
    p.snow_late[bollard] = 0.1
    frost_trees(p, hills, 1)
    # Light from below at night: soft and cool on the marble of the Opera, weaker on the museum and the library.
    p.turn[opera & p.has('built')] = 0.4
    p.turn[(museum | library) & p.has('built')] = 0.14
    p.sway[dark] = DARK / 255
    posts = set_far_lamps(p, 'bjorvika', lambda _: 18.4, trees)
    p.bare[posts] = p.rgb[posts]
    light_city(p, s, trees | hills | she_lies | posts, opera, library, museum)


def light_city(p, s, hidden, opera, library, museum):
    """Every light at night, from the list of the houses (see bjorvika_windows.py)."""
    covered = hidden | p.has('sky', 'water') | (opera & (s.x < 880))
    set_walls(p, s, WALLS, covered)
    set_holes(p, s.box(830, 470, 875, 551) & ~opera, clean(p.light < 0.56, 3), OFFICE, 11, 12)
    # The library is one open hall behind white fins. Under the part that stands out, one looks into its entrance.
    light_glass(p, s, library, LIBRARY_FLOORS, 0.4, (0.5, 0.66))
    light_glass(p, s, library, LIBRARY_ENTRANCE, 0.4, (0.7, 0.76))
    light_glass(p, s, museum, MUSEUM_TOP, 0.6, (0.38, 0.46), is_lighter=True)
    light_glass(p, s, museum & (p.light < 0.62), MUSEUM_HALL, 0.5, (0.7, 0.84))
    set_dots(p, s, [(118.5, 610), (150, 610), (183, 610), (216, 610)], ALWAYS, 5, 0.2, 0.7)
    light_opera(p, s)


def find_panes(p, rows, is_lighter=False):
    """The panes of a wall of glass between upright frames: runs of whole columns, each one (its first, its last). rows: the
    pixels of one floor. is_lighter: the frames are darker than the glass."""
    columns = np.where(rows.any(0))[0]
    light = np.where(rows, p.light, 0).sum(0)[columns] / rows.sum(0)[columns]
    around = np.convolve(np.pad(light, 6, mode='edge'), np.ones(13) / 13, 'valid')
    is_glass = light > around - 0.02 if is_lighter else light < around
    runs = np.split(np.arange(len(columns)), np.where(np.diff(is_glass))[0] + 1)
    return [(columns[run[0]], columns[run[-1]]) for run in runs if is_glass[run[0]]]


def light_glass(p, s, own, floors, hue, strength, is_lighter=False):
    """Each pane glows from its top to its foot. floors: left, top, right, bottom of each one. strength: the least and the most."""
    random = np.random.default_rng(4)
    column = np.arange(p.shape[1])[None]
    for floor in floors:
        rows = own & s.box(*floor)
        for first, last in find_panes(p, rows, is_lighter):
            pane = rows & (column >= first) & (column <= last)
            light_up(p, pane, HALL, 0.5, hue, random.uniform(*strength))


def light_opera(p, s):
    """The 2 halls of the Opera as one looks into them: the round wall of warm oak with its balconies, brighter in its middle, the
    pale galleries beside it, white columns, a bright ceiling along the roof and a bright floor. The thin frames of the glass are only
    a bit darker."""
    high, long_ = p.on_sheet(*HIGH_HALL), p.on_sheet(*LONG_HALL)
    halls = high | long_
    ceiling = np.where(high, s.y - 555, s.y - s.at(LONG_CEILING))
    # The round wall comes toward us in its middle, and turns away from us at both ends.
    round_ = np.sqrt(np.clip(1 - ((s.x - OAK_WALL[0]) / OAK_WALL[1]) ** 2, 0, 1))
    is_oak = round_ > 0
    slats = 0.03 * np.cos(s.x * 2 * np.pi / 4.8)
    strength = np.where(is_oak, 0.32 + 0.4 * round_ + slats, 0.7)
    hue = np.where(is_oak, 0.02 + 0.1 * round_, 0.36)
    for row in BALCONIES:
        rail, shade = is_oak & (np.abs(s.y - row) < 1), is_oak & (s.y > row + 1) & (s.y < row + 4)
        strength[shade] *= 0.72
        strength[rail], hue[rail] = 1, 0.26
    near_roof = (ceiling < 4) & (s.x > 524)
    floor = s.y > 607.5
    strength[near_roof], hue[near_roof] = 0.94, 0.5
    strength[floor], hue[floor] = 0.94, 0.44
    # The end of the high hall is all glass: one sees the paler light of its other side through it.
    end = high & (s.x < 524)
    strength[end] = (0.32 + 0.6 * blur(p.light, 1))[end]
    hue[end] = 0.5
    columns = np.zeros(p.shape, bool)
    for top in (538.7, 581.5, 613):
        columns |= high & (np.abs(s.x - top + (s.y - 555) * 0.28) < 2.2)
    for foot in (632, 676, 722, 770, 818, 850):
        columns |= long_ & (np.abs(s.x - foot - (612 - s.y) * 0.2) < 1.5) & (ceiling > 3)
    strength[columns], hue[columns] = 1, 0.5
    frames = (np.abs((s.x - HALL_FRAMES[0]) % HALL_FRAMES[1]) < 1.2) & ~end
    frames |= np.where(high, np.isin(np.round(s.y), [571, 591]), np.isin(np.round(s.y), [580, 596]))
    light_up(p, halls, HALL, 0.5, 0.1, 0.5)
    set_glow(p, halls, hue, np.where(frames & ~columns, 0.6 * strength, strength))
