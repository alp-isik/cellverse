"""Paris from the closed end of the Avenue de Camoëns: 2 houses of cream stone, a stone railing with 2 lamps, and the Eiffel Tower
behind the chestnut trees (see make-whole.py). Code draws the bare trees, and what stands behind them."""

import numpy as np

from bare_trees import BARK, draw_bare_trees
from city_masks import SKY, Sheet, frost_trees, get_layers, is_sky, set_falling
from city_windows import (
    ALWAYS,
    HOME,
    light_behind,
    light_up,
    name_shapes,
    read_lights,
    set_lights,
)
from painted_pieces import GREY
from whole_painting import SHEET_TOP, SNOW_START, blur, clean, make_noise, widen

PAINTING = BARE = 'avenue-de-camoens/summer-nano.png'
# The street is one level floor, 1.6 m under us: 1 bottom is 5.6 m.
HORIZON = 238.3
GREEN_SPRITES = ()
MIDDLES = {}
PARTS = {}
# The swifts have the picture of the swallows of the dry hills.
HILLS = '../../hills/hills-animals.png'
SPRITES = {
    'swallowUp': (HILLS, (748, 570, 926, 732), 14, 2),
    'swallowDown': (HILLS, (952, 638, 1130, 760), 14, 2),
}
__all__ = ['GREEN_SPRITES', 'MIDDLES', 'PAINTING', 'PARTS', 'SPRITES']

LIGHTS = read_lights('camoens')

# Shapes on the sheet, as a picture viewer shows them.
LEFT_HOUSE = [
    *((0, 78), (526, 78), (529, 90), (529, 432), (533, 436), (524, 456), (520, 480), (508, 526)),
    *((503, 540), (503, 676), (0, 780)),
]
RIGHT_HOUSE = [
    *((1163, 78), (1536, 78), (1536, 820), (1203, 742), (1202, 520), (1196, 508), (1200, 500)),
    *((1196, 480), (1186, 440), (1172, 380), (1166, 352), (1154, 330), (1158, 318), (1172, 314)),
    (1172, 100),
]
TOWER = [
    (690, 110),
    (714, 110),
    (722, 220),
    (756, 480),
    (768, 590),
    (640, 590),
    (650, 480),
    (684, 220),
]
# Where the ground begins: the foot of the left house, of the railing and of the right house.
GROUND = [
    *((0, 768), (257, 743), (258, 771), (455, 776), (456, 780), (532, 781), (766, 787), (848, 791)),
    *((1058, 794), (1145, 798), (1146, 727), (1203, 740), (1300, 754), (1536, 817)),
]
# The lower edge of the curb: the cobbles begin there.
CURB = [
    *((0, 782), (310, 795), (490, 803), (808, 818), (1022, 826), (1110, 835), (1255, 868)),
    *((1430, 926), (1536, 975)),
]
RAILING = [
    *((256, 673), (326, 673), (326, 676), (456, 674), (532, 676), (764, 677), (850, 679)),
    *(
        (1058, 680),
        (1145, 678),
        (1145, 695),
        (1141, 697),
        (1141, 770),
        (1146, 774),
        (1146, 800),
        (1058, 798),
        (848, 793),
        (532, 783),
        (256, 773),
    ),
]
# The leaves show between the balusters of these 2 fields.
FIELDS = [(531, 692, 767, 762), (847, 694, 1061, 768)]
LEFT_LAMP = [
    *((282, 350), (300, 350), (303, 366), (313, 384), (310, 392), (304, 434), (297, 442)),
    *((297, 590), (303, 612), (303, 660), (311, 675), (272, 675), (279, 660), (279, 612)),
    *((286, 590), (286, 442), (278, 434), (271, 392), (270, 384), (279, 366)),
]
RIGHT_LAMP = [
    *((1088, 278), (1112, 278), (1114, 294), (1126, 312), (1124, 326), (1114, 380), (1108, 390)),
    *((1106, 400), (1106, 586), (1111, 592), (1111, 604), (1117, 608), (1115, 660), (1123, 682)),
    *((1078, 682), (1084, 660), (1084, 608), (1090, 604), (1090, 592), (1094, 586), (1094, 400)),
    *((1090, 390), (1086, 380), (1076, 326), (1074, 312), (1086, 294)),
]
LAMP_GLASS = [
    [(275, 387), (309, 387), (301, 431), (283, 431)],
    [(1079, 322), (1121, 322), (1112, 380), (1088, 380)],
]
# The iron gate right of the railing, and the bars and the 2 rails of the fence beside it.
GATE = (1200, 570, 1292, 756)
FENCE_BARS = [1139, 1148, 1157, 1166, 1175, 1184, 1193]
FENCE_RAILS = [[(1138, 614), (1203, 611)], [(1143, 718.5), (1203, 722)]]
# The crowns of the chestnuts: the column of the trunk and the row of the top.
TREES = [
    *((521, 534), (566, 556), (634, 542), (686, 592), (737, 574), (806, 584), (884, 543)),
    *((952, 584), (1006, 572), (1052, 592), (1124, 560), (1184, 566)),
]
# Their trunks go on behind the railing.
TREE_FOOT = 716
TREES_AWAY = 5.6
# The rail of the railing, and the upper rail of the iron fence right of it.
RAILS = [(499, 686), (1137, 686), (1138, 612), (1204, 612)]
# How far away the 2 houses are at each column: they run to one point on the horizon.
VANISHING = 907
ROOFS_LOW = [(768, 540), (921, 532), (921, 552), (768, 558)]
SLATE = [
    *((922, 416), (988, 410), (988, 392), (1062, 392), (1062, 402), (1170, 390), (1192, 458)),
    *((1130, 461), (1060, 466), (924, 477)),
]
# The low house behind the trees and the one with the slate roof beside it, how far away they are, and their stone.
LOW_HOUSE, LOW_AWAY = (776, 919), 11.8
CORNER_HOUSE, CORNER_AWAY = (919, 1207), 9.8
TOWER_AWAY = 45
# How much of its own light each row of the tower gets: the mast, the cabin, the tall middle part and the legs. The lamps shine up from
# each deck, and the decks are dark.
TOWER_LIGHT = [
    *(
        (110, 0.12),
        (170, 0.16),
        (176, 0.8),
        (188, 0.8),
        (190, 0.4),
        (221, 0.5),
        (223, 0.8),
        (478, 1),
    ),
    *((480, 0.8), (483, 0.7), (486, 0.36), (516, 0.44), (518, 0.86), (600, 1)),
]
TOWER_MIDDLE, TOWER_HALF = 702, [(222, 12), (350, 18), (481, 34)]
# Its windows on the first floor, with their railings: left, top, right, bottom. The next floors are the same, so many rows lower.
WINDOWS = [
    *(((947, 487, 979, 540), 67), ((1026, 481, 1052, 527), 68)),
    *(((1138, 473, 1166, 520), 70), ((1082, 477, 1096, 524), 69)),
]
# Lines where one thing ends before another one of its color (see find_fog_cuts in check_painting.py): the rail, a post
# and the bars of the fence, and the corner of a house.
REAL_EDGES = {
    *(('row', y) for y in (675, 677, 678, 679)),
    *(('column', x) for x in (530, 918, 1139, 1141, 1146, 1148, 1155, 1203)),
}
# The upper edges of what catches snow on the 2 houses, from the left to the right.
LEDGES = [
    *([(0, 412), (505, 545)], [(0, 88), (322, 294)], [(326, 300), (458, 375)]),
    *([(1203, 498), (1536, 332)], [(1232, 232), (1366, 78)], [(1156, 326), (1242, 296)]),
]


def fix_bare(p, _):
    return p.bare


def describe(p):
    s = Sheet(p, HORIZON)
    gap = close_gap(p, s)
    r, g, b = (p.rgb[..., i] for i in range(3))
    lamps = p.on_sheet(*LEFT_LAMP) | p.on_sheet(*RIGHT_LAMP)
    glass = np.any([p.on_sheet(*pane) for pane in LAMP_GLASS], 0)
    left_house = p.on_sheet(*LEFT_HOUSE)
    right_house = p.on_sheet(*RIGHT_HOUSE) & ~gap
    sky = is_sky(p.rgb, 40) & (s.y < 640) & ~glass
    # The sky between the stones of the roof railing is paler.
    sky |= s.box(796, 524, 919, 552) & (b > r + 34) & (p.light > 0.5)
    # High up the painter closed the gaps between the bars of the tower with a pale blue.
    sky |= p.on_sheet(*TOWER) & (s.y > 226) & (s.y < 480) & (b > r - 6) & (p.light > 0.44)
    lamps &= ~(sky & ~glass)
    # Some green of the leaves lies on the posts.
    post = lamps & ~widen(~lamps, 1) & (s.y > 450) & (g > r + 3)
    p.rgb[post] = np.minimum(p.rgb, 30)[post]
    lamps &= glass | (p.light < 0.34) | post
    iron = s.box(*GATE) & (np.max(p.rgb, -1) < 62) & (np.ptp(p.rgb, -1) < 22)
    bars = np.any([np.abs(s.x - x) < 1.1 for x in FENCE_BARS], 0) & (s.y > 594) & (s.y < 732)
    bars |= np.any([np.abs(s.y - s.at(rail)) < 1.1 for rail in FENCE_RAILS], 0)
    iron |= bars & s.box(1137, 590, 1203, 734)
    p.rgb[iron] = np.minimum(p.rgb, 18)[iron]
    railing = p.on_sheet(*RAILING)
    # The leaves throw some green on the edges of the stone.
    stone = railing & (p.light > 0.45) & ~((g > r + 8) & (g > b + 24))
    edge = widen(stone, 2) & (g > r + 1) & (g > b + 6) & s.box(500, 670, 1146, 770)
    grey = p.light[..., None] * [262, 250, 226]
    p.rgb = np.where(edge[..., None], grey, p.rgb)
    r, g, b = (p.rgb[..., i] for i in range(3))
    crowns = find_crowns(p, s, sky, lamps | iron, railing, left_house | right_house)
    sky &= ~crowns
    p.fix_edges(sky)
    # The lowest leaves have a light line right over the railing.
    line = crowns & s.box(500, 674, 1146, 680)
    p.rgb = np.where(line[..., None], np.roll(p.rgb, 5, 0), p.rgb)

    p.set(np.ones(p.shape, bool), 'built')
    p.away[:] = CORNER_AWAY
    ground = s.y > s.at(GROUND)
    # The asphalt behind the fence.
    ground |= s.box(1138, 726, 1204, 800) & (p.light < 0.5) & (np.ptp(p.rgb, -1) < 24)
    ground &= ~railing & ~iron
    p.lay_floor(ground, HORIZON)
    p.set(ground, 'path')
    p.set(ground & (s.y > s.at(CURB)), 'cobbles')
    low_house = s.box(LOW_HOUSE[0] - 6, 520, LOW_HOUSE[1], 690)
    p.away[low_house] = LOW_AWAY
    beside = np.maximum(np.abs(VANISHING - s.x), 1)
    p.away[left_house & ~ground] = (2242 / beside)[left_house & ~ground]
    # Over the roof of the corner house, all stone there is of the right house.
    right_house |= s.box(1150, 78, 1207, 370) & ~sky & ~lamps
    p.away[right_house & ~ground] = (1216 / beside)[right_house & ~ground]
    tower = p.on_sheet(*TOWER) & ~sky & ~crowns & ~railing
    p.away[tower] = TOWER_AWAY
    front = railing & ~crowns
    p.away[front] = np.interp(s.x, [258, 1143], [2.65, 2.2])[front]
    p.away[iron] = np.interp(s.x, [1140, 1203, 1290], [3.2, 3.2, 2.9])[iron]
    p.away[lamps & (s.x < 600)] = 2.6
    p.away[lamps & (s.x > 600)] = 2.2
    roof_garden = s.box(1106, 374, 1170, 406) & (g > b + 12) & (g > r - 6) & ~lamps
    p.set(roof_garden, 'needle')
    p.set(sky, 'sky')
    p.away[sky] = 60

    p.measure_mirror(ground, np.zeros(p.shape, bool), lamps | iron, HORIZON)
    p.turn[:] = 1
    p.turn[p.has('built', 'cobbles', 'path')] = 0
    # The outer edges of the tall part stand before the lamps, and are darker.
    edge = (np.abs(s.x - TOWER_MIDDLE) > s.at(TOWER_HALF) - 3) & (s.y > 222) & (s.y < 481)
    p.turn[tower] = (np.interp(s.y, *zip(*TOWER_LIGHT, strict=True)) - 0.25 * edge)[tower]
    lay_snow(p, s, low_house, tower, lamps, front, iron, left_house | right_house)
    p.set(crowns, 'leaf')
    p.away[crowns] = TREES_AWAY
    p.sway[crowns] = 0.12
    set_falling(p, crowns, 4)
    # Behind the railing the trees are one dark hedge, and it falls last: a gap there would be a light spot of the house.
    p.turn[crowns & (s.y > s.at(RAILS))] = 0.97
    draw_winter(p, s, crowns, lamps | iron | front | ground)
    light_homes(p, s, crowns | lamps)


def close_gap(p, s):
    """The far house goes on behind the right one. The painter left a strip of sky between them, down to the street."""
    strip = s.box(1160, 398, 1207, 700)
    # The stone is warm, also at its rim.
    blue = (p.rgb[..., 2] > p.rgb[..., 0] + 8) & (p.light > 0.5) & strip
    gap = blue | (widen(blue, 3) & strip & ~p.on_sheet(*RIGHT_HOUSE))
    # The slate has a window farther to the left.
    beside = np.where((s.y < 460)[..., None], np.roll(p.rgb, 13, 1), np.roll(p.rgb, 24, 1))
    p.rgb = np.where(gap[..., None], beside, p.rgb)
    p.light = p.rgb @ GREY / 255
    return gap


def find_crowns(p, s, sky, iron, railing, houses):
    """The crowns of the chestnuts, also between the balusters and behind the gate."""
    r, g, b = (p.rgb[..., i] for i in range(3))
    leafy = (g > r + 5) & (g > b + 12)
    dark = (p.light < 0.3) & (g > r + 1) & (g > b - 8)
    band = s.box(499, 528, 1204, 682) & ~railing & (~houses | (leafy & (s.x < 506)))
    # The leaves at the rim of a crown have some of the sky in them.
    crowns = band & clean(leafy | dark, 3)
    crowns |= band & widen(crowns, 2) & ~is_sky(p.rgb, 48) & (g > r - 6) & (r < 200)
    crowns |= band & (s.y > 604)
    # A dark railing under a window is no leaf: the trees are one big shape.
    names = name_shapes(crowns)
    crowns &= names == np.bincount(names[crowns]).argmax()
    for (left, top, right, bottom), floor in WINDOWS:
        window = s.box(left - 3, top + floor, right + 3, bottom + floor)
        crowns &= ~window | widen(leafy, 1)
    crowns |= s.boxes(*FIELDS) & (leafy | dark | (p.light < 0.24))
    crowns |= s.box(1140, 680, 1202, 729) & ~railing
    return crowns & ~iron & ~sky


def paint_behind(p, s, hidden):
    """What stands behind the trees: the legs of the tower go down to its first deck, and the 2 houses to the street under us."""
    behind = get_layers(p)
    late = SNOW_START['built'] + 2

    def fill(mask, color, away, snow):
        own = mask & hidden
        behind[own] = np.dstack(
            [
                np.broadcast_to(color, (*p.shape, 3)),
                *np.broadcast_arrays(away, snow, 0, p.light)[:3],
            ]
        )[own]

    fill(np.ones(p.shape, bool), SKY, 60, 2)
    steel = np.where(s.y[..., None] % 5 < 2, [98, 92, 100], [86, 82, 92])
    fill(draw_legs(p, s), steel, TOWER_AWAY, late)
    # The feet of the tower stand behind the bare wood of its gardens.
    tops, wood = draw_far_wood(p, s)
    fill(s.y > tops, wood, 32, late)
    # The next row of trees stands farther away, in the haze.
    far = [(x, 672, 58 + 13 * np.sin(x * 1.7)) for x in range(512, 776, 21)]
    far = [(x, foot - SHEET_TOP, high) for x, foot, high in far]
    haze = draw_bare_trees(p.shape, far, seed=9, finest=0.2, wide=0.08, uneven=0.14)[..., 0]
    fill((haze < 0.55) & (s.x < 776) & (s.y < tops), [156, 146, 144], 28, late)
    stone = np.array([238, 221, 184])
    fill(s.box(LOW_HOUSE[0], 540, LOW_HOUSE[1], 800), stone, LOW_AWAY, late)
    fill(s.box(*(CORNER_HOUSE[0], 540, CORNER_HOUSE[1], 840)), stone, CORNER_AWAY, late)
    copy_windows(p, behind, hidden)
    return behind


def draw_far_wood(p, s):
    """A far wood with no leaves: the row where it begins at each column, and its color. One round crown stands beside the other, in
    3 rows, and each one is lighter at its top."""
    tops, wood = np.full(p.shape, 999.0), np.zeros((*p.shape, 3))
    twigs = make_noise(p.shape, 1.6, 3.5, 12)
    random = np.random.default_rng(12)
    for row, brown in ((640, [150, 140, 138]), (654, [138, 127, 122]), (670, [124, 112, 104])):
        for x in range(500, 780, 17):
            middle, wide = x + random.uniform(-5, 5), random.uniform(13, 19)
            top = row + random.uniform(-6, 6) + ((s.x - middle) / wide) ** 2 * 13
            own = (np.abs(s.x - middle) < wide) & (s.y > top)
            shade = 1.08 - 0.012 * np.clip(s.y - top, 0, 24) + 0.24 * (twigs - 0.5)
            wood[own] = (np.array(brown) * shade[..., None])[own]
            tops = np.where(own, np.minimum(tops, top), tops)
    return tops, wood


def draw_legs(p, s):
    """The 2 legs of the tower under its second deck, as far as the trees hide them, and the edge of the first deck."""
    legs = np.zeros(p.shape, bool)
    left, right = s.at([(0, 0)]), s.at([(0, 0)])
    for side, outer, inner in ((1, 647, 681), (-1, 762, 724)):
        slope = np.where(s.y < 604, 0.22, 0.3) * side
        left = outer - slope * (s.y - 547) if side == 1 else outer - slope * (s.y - 571)
        right = inner - 0.1 * side * (s.y - 547)
        low, high = np.minimum(left, right), np.maximum(left, right)
        edge = (np.abs(s.x - left) < 1.6) | (np.abs(s.x - right) < 1.6)
        share = (s.x - low) / np.maximum(high - low, 1)
        turn = (s.y - 547) / 22 % 1
        bars = (np.abs(share - turn) < 0.05) | (np.abs(share - 1 + turn) < 0.05) | (turn < 0.09)
        legs |= edge | (bars & (share > 0) & (share < 1))
    legs &= (s.y > 540) & (s.y < 690)
    deck = s.box(630, 586, 776, 598) & ((s.y < 589) | (s.y > 595) | (s.x % 9 < 2))
    return legs | deck


def copy_windows(p, behind, hidden):
    """The lower floors of the corner house have the windows of its first floor, and the low house has tall ones too."""
    for (left, top, right, bottom), floor in WINDOWS:
        for down in (floor, 2 * floor):
            paste(p, behind, hidden, (left, top, right, bottom), 0, down)
    for across, down in ((-218, 77), (-218, 145), (-164, 76), (-164, 144)):
        paste(p, behind, hidden, WINDOWS[1][0], across, down, LOW_AWAY)


def paste(p, behind, hidden, box, across, down, away=None):
    left, top, right, bottom = box
    source = np.s_[top - SHEET_TOP : bottom - SHEET_TOP, left:right]
    place = np.s_[
        top + down - SHEET_TOP : bottom + down - SHEET_TOP, left + across : right + across
    ]
    own = hidden[place]
    behind[place][own, :3] = p.rgb[source][own]
    # The glass between the white frame and the dark railing.
    glass = (p.light[source] < 0.5) & (np.max(p.rgb[source], -1) > 34)
    behind[place][own, 5] = np.where(glass, HOME, 0)[own]
    if away:
        behind[place][own, 3] = away


def draw_winter(p, s, crowns, before):
    hidden = widen(crowns, 3) & ~before & ~is_sky(p.rgb, 12)
    trees = [(x, TREE_FOOT - SHEET_TOP, TREE_FOOT - top) for x, top in TREES]
    twigs = draw_bare_trees(p.shape, trees, finest=0.19, wide=0.1, uneven=0.12)
    trunks = np.any([(np.abs(s.x - x) < 3) & (s.y > TREE_FOOT - 8) for x, _ in TREES], 0)
    twigs = np.where(trunks[..., None], 0.1, twigs)
    layers = paint_behind(p, s, hidden)
    behind, away, start, lights = layers[..., :3], *np.moveaxis(layers[..., 3:], 2, 0)
    # The rim of a crown has some green in it. It goes with the leaves.
    rim = hidden & ~crowns
    p.rgb = np.where(rim[..., None] & ~is_sky(behind, 12)[..., None], behind, p.rgb)
    # The steel of the tower and the far trees are nearly as brown as a twig. One hides the other, and they do not mix.
    far = (away > 20) & (away < 60)
    twigs[far] = np.where(twigs[far] < 0.62, 0, 1)
    over_sky = crowns & is_sky(behind, 12)
    clear = twigs[..., 0] > 0.8
    p.set(over_sky & clear, 'crown')
    on_houses = crowns & ~over_sky
    p.set(on_houses, 'near_leaf')
    # A bough stands before what the leaves hid.
    p.boughs = on_houses & (twigs[..., 0] < 0.5)
    p.away[on_houses] = np.where(p.boughs, TREES_AWAY, away)[on_houses]
    bare = behind * twigs + BARK * (1 - twigs)
    bare = np.where(over_sky[..., None], BARK + 40 * twigs, bare)
    p.bare = np.where(crowns[..., None], bare, p.rgb)
    frost_trees(p, crowns, 1, p.bare)
    between = on_houses & clear
    p.snow_late[between] = (start - SNOW_START['near_leaf'])[between]
    light_behind(p, lights, between, join=3)


def lay_snow(p, s, low_house, tower, lamps, railing, iron, houses):
    """Snow lies on the roofs, the ledges and the railing, and not on a wall."""
    built = p.has('built')
    p.snow_late[built] = 2
    roofs = (p.on_sheet(*SLATE) & (p.light < 0.42) & (p.rgb[..., 0] < 100)) | s.box(
        1000, 382, 1060, 394
    )
    p.snow_late[built & roofs] = 0.1
    top = low_house & built & ~np.roll(built, 2, 0)
    p.snow_late[top] = -0.3
    for ledge in LEDGES:
        (first, _), (last, _) = ledge[0], ledge[-1]
        row = s.at(ledge)
        p.snow_late[
            houses & built & (s.x >= first) & (s.x <= last) & (np.abs(s.y - row - 2) < 3)
        ] = -0.2
    p.snow_late[railing & (s.y < s.at([(256, 678), (1145, 685)]))] = -0.5
    # The asphalt is dark, but it is as cold as the cobbles.
    p.snow_late[p.has('path')] = np.where(blur(p.light, 4) < 0.36, -0.55, -0.3)[p.has('path')]
    p.snow_late[p.has('cobbles')] -= 0.12
    foot = s.at([(256, 764), (455, 768), (766, 779), (1058, 790), (1145, 792)])
    p.snow_late[railing & (np.abs(s.y - foot + 12) < 2)] = -0.1
    p.snow_late[tower | iron] = 2
    p.snow_late[lamps] = 2
    p.snow_late[lamps & ~np.roll(lamps, 3, 0)] = -0.1


def light_homes(p, s, hidden):
    """The homes, and the 2 lamps. What the tower gets of its own light is in describe."""
    # The bars before a window do not glow.
    bars = np.max(p.rgb, -1) < 34
    set_lights(p, LIGHTS['buildings'], hidden | bars, seed=4, frames=bars, deep=0.3)
    for pane in LAMP_GLASS:
        own = p.on_sheet(*pane) & (p.light > 0.4)
        light_up(p, own, ALWAYS, 0.5, 0.62, 1)
