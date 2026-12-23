"""Oslo from the wooden steps of Aker Brygge: the lighthouse, the clock tower and the floating saunas, with the City Hall and
the rampart of Akershus over the water (see make-whole.py). The bare painting is the same place in January, with no
leaves."""

import numpy as np

import city_masks
from akerbrygge_blocks import WALLS, get_block_area, paint_blocks
from city_masks import Sheet, frost_trees, is_sky, keep_snow_off, set_falling
from city_windows import ALWAYS, light_up, read_lights, set_dots, set_lights, set_walls
from oslo_pieces import GREEN_SPRITES, MIDDLES, pick
from painted_pieces import GREY, grow
from whole_painting import clean, widen

PAINTING = 'aker-brygge.png'
BARE = 'aker-brygge-bare.png'
# The promenade, the steps and the water count as one level floor, 4.2 m under us: 1 bottom is 9.3 m.
HORIZON = 175.8
PARTS = {}
SPRITES = pick('motorboat')
__all__ = [
    'BARE',
    'GREEN_SPRITES',
    'HORIZON',
    'MIDDLES',
    'PAINTING',
    'PARTS',
    'SPRITES',
]

LIGHTS = read_lights('akerbrygge')

# Shapes on the sheet, as a picture viewer shows them. The foot of the houses at the left.
HOUSES = [(0, 572), (155, 557), (357, 539)]
# The edge of the steps and of the low walk to the water, from far to near.
EDGE = [
    *((513, 546), (526, 545), (539, 550), (564, 569.5), (579, 576), (598, 590), (630, 606)),
    *((670, 631), (694, 647), (728, 667), (750, 677), (777, 681), (1000, 744), (1180, 799)),
    *((1300, 836), (1536, 910)),
]
# Where the stones of the promenade end and the planks begin.
PLANKS = [(0, 905), (100, 820), (275, 672), (452, 537), (1536, 530)]
# Where the water begins at the far quays and boats.
SHORE = [(486, 527.5), (700, 527), (840, 528), (985, 531), (1536, 531.5)]
# The houses under the edge of their roofs: a line over the roof would take some sky with it.
HOUSE_WALLS = [
    *((0, 78), (20, 78), (146, 180), (146, 214), (157, 229), (158, 204), (198, 216)),
    *((200, 236), (353, 372), (353, 560), (0, 580)),
]
# The balconies with plants.
BALCONIES = [(60, 214, 102, 258), (90, 298, 127, 338), (90, 372, 127, 412), (53, 428, 92, 468)]
# The glass room at the top of the lighthouse, and its panes.
LANTERN = (434, 379, 470, 399)
LANTERN_PANES = [(435, 380, 442, 398), (444, 380, 458, 398), (460, 380, 468, 398)]
# Its rail left and right of it, before the sky.
LIGHTHOUSE_RAILS = (421, 396, 433, 416), (469, 396, 483, 416)
LIGHTHOUSE = [
    *((419, 534), (423, 420), (418, 395), (429, 378), (448, 349), (454, 349), (473, 378)),
    *((484, 395), (479, 420), (489, 534)),
]
KIOSK = [(371, 489), (418, 489), (420, 501), (418, 540), (371, 540)]
CLOCK_TOWER = [
    *(
        (642, 549),
        (642, 541),
        (646, 533),
        (652, 480),
        (644, 474),
        (642, 444),
        (662, 398),
        (668, 398),
    ),
    *((688, 444), (686, 474), (680, 480), (686, 533), (695, 541), (695, 549)),
]
PIER = [(517, 541), (695, 541), (695, 549), (517, 548)]
RAIL = (488, 529, 554, 550)
GANGWAY = [(563, 570), (569, 548), (697, 587), (695, 610), (685, 610), (579, 578)]
RESTAURANT_BOAT = [
    *(
        (746, 533),
        (793, 533),
        (793, 518),
        (976, 517),
        (977, 533),
        (1008, 535),
        (1008, 541),
        (1003, 541),
    ),
    *((1003, 552), (943, 552), (943, 592), (863, 592), (863, 562), (780, 558), (749, 551)),
]
DECK = (746, 518, 793, 534)
SAUNAS = [
    [(675, 550), (704, 548), (780, 554), (780, 609), (677, 609)],
    [(779, 556), (800, 555), (863, 562), (863, 608), (779, 608)],
    [(941, 551), (986, 549), (1037, 553), (1037, 604), (942, 605)],
    [(1036, 553), (1093, 552), (1119, 557), (1118, 604), (1036, 604)],
]
DOCKS = [
    [(632, 605), (686, 608), (692, 605), (945, 601), (945, 616), (684, 618), (632, 610)],
    [
        (921, 601),
        (942, 603),
        (1118, 602),
        (1300, 599),
        (1350, 602),
        (1350, 612),
        (968, 616),
        (921, 607),
    ],
]
NEAR_DOCK = [
    *((728, 667), (820, 666), (1363, 661), (1369, 663), (1369, 676), (1060, 682)),
    *((820, 685), (780, 684), (750, 677)),
]
# The white electric posts, and the cleats of the near and of the far docks: left, top, right, bottom.
POSTS = [(747, 625, 765, 672), (1304, 623, 1322, 665)]
NEAR_CLEATS = [
    *((876, 659, 889, 671), (1013, 657, 1026, 669), (1165, 655, 1178, 668), (1344, 653, 1356, 665)),
]
FAR_CLEATS = [
    *((896, 598, 905, 608), (1140, 596, 1150, 605), (1200, 596, 1210, 605), (1255, 596, 1264, 604)),
    (1325, 596, 1335, 604),
]
OLD_SHIP = [(1226, 513), (1336, 513), (1330, 534), (1236, 534)]
MASTS = (1226, 446, 1336, 520)
# The lamp poles: left, top, right, foot. The first one is near.
POLES = [(176, 307, 199, 581), (305, 388, 321, 558), (358, 416, 371, 545), (386, 435, 398, 492)]
# The red boxes with flowers: left, top, right, foot.
BOXES = [(75, 526, 197, 586), (240, 526, 306, 561), (313, 521, 359, 551)]
# The row where the bushes in them begin when the flowers are gone.
BUSHES = [548, 536, 530]
CITY_HALL = [(489, 372, 545, 520), (574, 375, 630, 520), (489, 440, 642, 520)]
# The slanted edge of the roof of the shipyard hall.
ROOF_EDGE = [(153, 196), (200, 210), (359, 354), (357, 370), (200, 226), (153, 212)]
RAMPART = [(1076, 478), (1205, 471), (1536, 462), (1536, 520), (1076, 520)]
SHEDS = [(1180, 503, 1214, 521), (1403, 503, 1459, 522)]


def read_bare(p, bare):
    p.rgb, p.bare = paint_blocks(p.rgb, bare)
    p.light = p.rgb @ GREY / 255


def fix_bare(p, _):
    # The glass mirrors the trees, and some balconies have plants: later they take the colors of the bare painting.
    panes = p.has('window') & (p.x < 150)
    for left, top, right, bottom in BALCONIES:
        panes |= p.on_sheet((left, top), (right, top), (right, bottom), (left, bottom))
    return np.where(panes[..., None], p.bare, city_masks.fix_bare(p, p.bare))


def describe(p):
    s = Sheet(p, HORIZON)
    r, g, b = (p.rgb[..., i] for i in range(3))
    green = (g > r + 10) & (g > b + 14)
    differs = np.abs(p.bare - p.rgb).max(-1) > 30
    # Glass that mirrors the sky has its color.
    glass = p.on_sheet(*HOUSE_WALLS) | s.box(*LANTERN)
    sky = is_sky(p.rgb) & (s.y < 480) & ~glass
    # Between the thin bars of the lighthouse, the sky has some of their white.
    sky |= s.boxes(*LIGHTHOUSE_RAILS) & (b > r + 14)
    bare_sky = is_sky(p.bare, 34) & (s.y < 480)
    houses = (s.x < 357) & (s.y < s.at(HOUSES)) & ~sky
    # The leaves behind the lighthouse and the clock tower fall too.
    behind = green & (s.y > 440)
    lighthouse, kiosk = p.on_sheet(*LIGHTHOUSE) & ~sky & ~behind, p.on_sheet(*KIOSK) & ~sky
    tower, pier = p.on_sheet(*CLOCK_TOWER) & ~sky & ~(behind & (s.y > 480)), p.on_sheet(*PIER)

    # What floats, or stands on a dock.
    saunas = np.any([p.on_sheet(*shape) for shape in SAUNAS], 0)
    restaurant = p.on_sheet(*RESTAURANT_BOAT) | (s.box(*DECK) & (p.light < 0.2))
    docks = np.any([p.on_sheet(*shape) for shape in DOCKS], 0)
    near_dock = p.on_sheet(*NEAR_DOCK)
    posts = clean(s.boxes(*POSTS) & ((p.light > 0.5) | (np.abs(r - b) < 24)), 3)
    near_cleats = s.boxes(*NEAR_CLEATS) & (p.light > 0.55)
    far_cleats = s.boxes(*FAR_CLEATS) & (p.light > 0.55)
    gangway = p.on_sheet(*GANGWAY) & (p.light > 0.56)
    rail = s.box(*RAIL) & (p.light > 0.5) & (s.y < 542)
    floats = saunas | restaurant | docks | near_dock | posts | near_cleats | far_cleats
    floats |= gangway | pier | tower | rail

    water = (s.x > 486) & (s.y > s.at(SHORE)) & (s.y < s.at(EDGE)) & ~floats
    masts = s.box(*MASTS) & (r > b + 34) & (r > g + 22) & ~green
    ship = (p.on_sheet(*OLD_SHIP) | masts) & ~sky
    water &= ~ship
    # The floor: the promenade, the steps and the low walk.
    left_floor = (s.x <= 513) & (s.y >= np.where(s.x < 357, s.at(HOUSES), 533))
    floor = left_floor | ((s.x > 513) & (s.y >= s.at(EDGE)))

    poles = np.zeros(p.shape, bool)
    pole_away = np.ones(p.shape)
    for left, top, end, foot in POLES:
        size = (end - left) / 23
        stem = s.box(left - 1, top, left + 10 * size, foot) & (p.light < 0.24)
        head = s.box(left + 5 * size, top, end, top + 48 * size) & ~sky
        head &= (p.light < 0.3) | (p.light > 0.62)
        poles |= stem | head
        pole_away = np.where(stem | head, float(s.foot(max(foot, 538))), pole_away)
    boxes = np.zeros(p.shape, bool)
    box_away = np.ones(p.shape)
    for left, top, end, foot in BOXES:
        inside = s.box(left, top, end, foot)
        own = inside & ((r > g + 60) | green | differs | (b > g + 12)) & ~poles
        own = clean(widen(own, 1), 5) & inside
        boxes |= own
        box_away = np.where(own, float(s.foot(foot)), box_away)
    floor &= ~(boxes | poles | kiosk | lighthouse)
    houses &= ~(boxes | poles)
    p.fix_edges(sky)
    r, g, b = (p.rgb[..., i] for i in range(3))

    p.set(np.ones(p.shape, bool), 'built')
    p.set(floor, 'cobbles')
    p.set(water, 'water')
    p.away[:] = 30
    p.away[(s.y > 512) & (s.x > 486)] = 16
    p.lay_floor(floor | water, HORIZON)
    p.away[houses] = s.foot(s.at(HOUSES))[houses]
    things = (
        (lighthouse, 534),
        (kiosk, 540),
        (tower | pier | rail, 549),
        (restaurant, 592),
        (docks | saunas | gangway | far_cleats, 614),
        (near_dock | posts | near_cleats, 682),
        (ship, 534),
    )
    for own, foot in things:
        p.away[own] = float(s.foot(foot))
    p.away[poles] = pole_away[poles]
    p.away[boxes] = box_away[boxes]

    near = houses | lighthouse | kiosk | floats | poles | boxes | ship
    land = ~(sky | water | floor | near) & (s.y < 533)
    hall = s.boxes(*CITY_HALL) & land & (~green | (s.y < 470))
    p.away[hall] = 46
    blocks = land & get_block_area(s)
    rampart = land & p.on_sheet(*RAMPART)
    p.away[rampart] = 17
    p.set(rampart & (s.y < 521) & ~s.boxes(*SHEDS), 'rock')
    trees = clean(land & differs & (green | widen(green, 3)), 3)
    hills = land & (g > r + 8) & ~trees & (s.y < 498) & ~hall & ~rampart
    hills = clean(widen(hills, 1), 5) & land & ~trees & ~hall & ~rampart & ~blocks
    p.away[hills] = 57
    p.set(hills, 'needle')
    # Bare twigs reach a bit farther than the leaves.
    p.is_high = (s.y < 480) & (s.x > 355)
    twigs = sky & ~bare_sky & p.is_high & (s.y > 400)
    p.rgb = np.where(twigs[..., None], grow(p.rgb, trees, 14), p.rgb)
    p.set(trees, 'leaf')
    p.set(trees & bare_sky, 'crown')
    p.away[trees] = np.where(s.x > 1060, 18, 24)[trees]
    p.away[trees & (s.x < 420)] = 14
    p.set(twigs, 'twig')
    p.away[twigs] = np.where(s.x > 1060, 18, 14)[twigs]
    plants = clean(boxes & (green | differs), 3)
    p.set(plants, 'leaf')
    p.set(sky & ~twigs, 'sky')
    p.away[sky & ~twigs] = 60
    near_leaves = sky & ~twigs & widen(trees & p.is_high, 4)
    p.rgb = np.where(near_leaves[..., None], grow(p.rgb, ~near_leaves, 5), p.rgb)

    p.measure_mirror(
        floor, water, poles | boxes | gangway | near_cleats | far_cleats | rail, HORIZON
    )
    leaves = p.has('leaf', 'crown', 'twig')
    p.sway[leaves] = 0.1
    p.sway[plants] = 0.24
    p.turn[~p.has('water')] = 1
    p.turn[p.has('built', 'cobbles', 'rock')] = 0
    # The steps and the low walk are planks, the promenade is stone.
    p.turn[floor & (s.y > s.at(PLANKS))] = 1
    set_falling(p, leaves, 4)
    frost_trees(p, trees & p.has('leaf', 'crown', 'twig'), 1, p.bare, 0.01)
    lay_snow(p, s, houses, hall, blocks, tower, lighthouse, boxes, saunas | restaurant)
    # A post and the glass of its lamps stay dark: snow lies only on what is on top.
    keep_snow_off(p, poles, 2)
    # Light from below at night: the lighthouse, and weaker the City Hall and the clock tower.
    p.turn[lighthouse] = 0.45
    p.turn[hall & p.has('built')] = 0.3
    p.turn[tower] = 0.3
    light_city(p, s, plants | trees | poles | boxes | sky | tower)


def lay_snow(p, s, houses, hall, blocks, tower, lighthouse, boxes, floating):
    """Snow lies on what looks up: the roofs, the awnings, the balconies and the edges, and not on a wall."""
    for walls, ledge in (
        (houses, 2),
        (hall, 3),
        (blocks & p.has('built'), 3),
        (tower & (s.y > 446), 3),
        (floating, 4),
    ):
        keep_snow_off(p, walls, ledge)
    keep_snow_off(p, lighthouse & (s.y > 400), 2)
    p.snow_late[houses & p.on_sheet(*ROOF_EDGE)] = -0.3
    # Over the plants in a box, the bare painting shows the wall behind them.
    for (left, top, end, foot), bush in zip(BOXES, BUSHES, strict=True):
        p.snow_late[boxes & s.box(left, top, end, bush)] = 2
        p.snow_late[boxes & s.box(left, bush + 14, end, foot)] = 0.4


def light_city(p, s, hidden):
    """Every light at night, from the list of the houses and lamps (lights/akerbrygge.json)."""
    set_lights(p, LIGHTS['buildings'], hidden)
    set_walls(p, s, WALLS, hidden)
    for lamp in LIGHTS['lamps']:
        own = np.hypot(s.x - lamp['x'], s.y - lamp['y']) < max(1.8, 5 * lamp['reach'] / 200)
        light_up(p, own & ~p.has('sky'), ALWAYS, 0.5, 0.8, 1)
    light_up(p, s.boxes(*LANTERN_PANES), ALWAYS, 0.5, 0.45, 0.95)
    for dial in LIGHTS['dials']:
        own = np.hypot((s.x - dial['x']) / dial['wide'], (s.y - dial['y']) / dial['high']) < 1
        light_up(p, own, ALWAYS, 0.5, 0.5, 0.62)
    # The strings of lamps along the far quays, as the dots that they are from here.
    lamps = [
        (x, 511) for x in (*range(500, 640, 34), *range(700, 1070, 34), *range(1100, 1536, 48))
    ]
    set_dots(p, s, lamps, ALWAYS, 2.4, 0.3, 0.95)
