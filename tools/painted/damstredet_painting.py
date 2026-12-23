"""Damstredet, a small street of old wooden houses in Oslo: the black house with its garden, the white gable, and 3 lamps (see
make-whole.py). damstredet_winter.py draws it with no leaves."""

import numpy as np

from city_masks import Sheet, frost_trees, is_sky, keep_snow_off, set_falling
from city_windows import ALWAYS, light_up, read_lights, set_lights
from damstredet_winter import FAR_ROOF, GABLE, draw_winter
from oslo_pieces import GREEN_SPRITES, MIDDLES
from painted_pieces import GREY, grow
from sky_sheets import pick_clouds
from whole_painting import blur, clean, narrow, widen

PAINTING = BARE = 'damstredet/summer.png'
# The street is one level floor. 1 bottom is about 4 m.
HORIZON = 184.2
PARTS = {}
# The smoke of the chimneys.
SPRITES = pick_clouds('cloudTiny', 'cloudSoft', 'cloudRagged')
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

LIGHTS = read_lights('damstredet')

# Shapes on the sheet, as a picture viewer shows them.
STREET = [
    *((0, 822), (276, 800), (490, 797), (600, 752), (660, 716), (770, 698), (862, 692), (852, 726)),
    *((950, 752), (1170, 812), (1460, 940), (1460, 943), (0, 943)),
]
LAWN = [
    *(
        (1150, 800),
        (1178, 822),
        (1190, 806),
        (1300, 786),
        (1420, 796),
        (1536, 812),
        (1536, 943),
        (1466, 943),
    ),
    *((1300, 872), (1200, 828)),
]
# The green lamp near us, from its top to its foot.
LAMP = [
    *((1262, 276), (1268, 290), (1275, 306), (1280, 314), (1297, 326), (1297, 332), (1290, 334)),
    *((1281, 384), (1278, 394), (1274, 402), (1276, 420), (1274, 436), (1273, 624), (1277, 636)),
    *((1280, 668), (1279, 776), (1284, 792), (1289, 800), (1288, 840), (1244, 840), (1245, 800)),
    *((1249, 792), (1253, 776), (1251, 668), (1255, 636), (1257, 624), (1257, 436), (1254, 420)),
    *((1254, 402), (1249, 388), (1244, 380), (1236, 334), (1231, 330), (1233, 324), (1247, 312)),
    *((1252, 300), (1258, 290)),
]
# The glass of the 3 lamps. The sky beside it is sky.
LAMP_GLASS = [
    [(628, 460), (653, 460), (645, 491), (636, 491)],
    [(1104, 450), (1134, 450), (1130, 512), (1108, 512)],
    [(1239, 330), (1294, 330), (1284, 386), (1248, 386)],
]
# How far away the houses are, by their column.
LEFT_FAR = [0, 598, 604, 632, 656, 720], [2.3, 2.3, 2.5, 3.2, 3.8, 5.4]
RIGHT_FAR = [860, 950, 956, 1176, 1350, 1536], [3.6, 2.6, 2.5, 1.55, 1.7, 1.6]
# The houses down the street, and the grey ones and the hill far behind them.
FAR_HOUSE, GREY_HOUSES = (722, 520, 866, 702), (682, 470, 945, 590)
# The orange house and the white one before them, with their gutters and the pipe: grey too, but near us.
NEAR_HOUSES = [
    *((850, 558), (850, 550), (866, 540), (900, 517), (934, 495), (936, 488), (936, 480)),
    *((946, 476), (946, 640), (862, 640), (862, 582), (852, 570)),
]
# The garden: behind the fence, in the bed, on the trellis, and over the black fence.
GARDEN = [
    *((0, 430, 268, 645), (270, 520, 494, 802), (354, 510, 582, 745), (528, 608, 600, 660)),
    *((0, 640, 270, 716), (654, 655, 716, 724), (718, 665, 776, 706), (843, 630, 866, 692)),
]
# Where nothing of the wall behind the garden can be seen: the hollyhocks, the roses, and the bed.
THICK = [
    [
        (104, 470),
        (124, 470),
        (160, 484),
        (180, 530),
        (196, 556),
        (237, 584),
        (237, 645),
        (104, 645),
    ],
    [(360, 530), (440, 530), (470, 516), (545, 516), (580, 580), (580, 626), (522, 626), (522, 700)]
    + [(484, 700), (484, 797), (279, 797), (279, 716), (271, 716), (271, 650), (360, 650)],
]
DAISIES = [
    *((1150, 712), (1166, 698), (1192, 682), (1232, 680), (1256, 704), (1256, 757), (1166, 757)),
    (1150, 734),
]
# The crown of the tree down the street.
STREET_CROWN = [
    *(
        (680, 545),
        (700, 524),
        (740, 520),
        (766, 518),
        (784, 536),
        (800, 547),
        (812, 580),
        (810, 646),
    ),
    *((784, 650), (770, 664), (722, 664), (720, 604), (692, 570)),
]
# Its trunk, and the bush under it.
STREET_BUSH = (718, 665, 776, 706)
FLOWERPOTS = (1148, 678, 1258, 757), (1430, 734, 1514, 802)
TREES = (0, 78, 420, 440), (678, 520, 812, 668), (1184, 300, 1536, 802)
FENCE, BENCH = (0, 636, 270, 716), (1298, 678, 1476, 834)
# The roofs: what is tile inside these boxes gets snow.
ROOFS = (90, 200, 650, 440), (628, 505, 728, 612), (770, 540, 856, 604), (850, 480, 960, 560)
ROOFS += ((940, 310, 1362, 510),)
# The lower edge of the roof of the orange house.
ORANGE_EAVES = [(850, 557), (945, 506)]
CHIMNEYS = (
    (374, 186, 426, 258),
    (1080, 306, 1108, 388),
    (1108, 306, 1132, 374),
    (658, 510, 681, 545),
)


def read_bare(p, _):
    p.bare = p.rgb.copy()


def fix_bare(p, _):
    return p.bare


def describe(p):
    s = Sheet(p, HORIZON)
    r, g, b = (p.rgb[..., i] for i in range(3))
    glass = np.any([p.on_sheet(*pane) for pane in LAMP_GLASS], 0)
    sky = is_sky(p.rgb) & (s.y < 530) & ~glass & ~s.box(110, 350, 600, 640)
    p.fix_edges(sky)
    lamp = p.on_sheet(*LAMP) & ~sky
    street = p.on_sheet(*STREET)
    green = (g > r + 10) & (g > b + 14)
    # Light green pickets, and leaves between them.
    pale = s.box(*FENCE) & (p.light > 0.4) & (np.ptp(p.rgb, -1) < 66)
    bright = (np.ptp(p.rgb, -1) > 62) & (b > g + 4) | (r > g + 60) & (b > g + 6)
    yellow = (r > 190) & (g > 150) & (b < 70)
    garden = s.boxes(*GARDEN) & ~pale & ~street & ~sky
    brick_shadow = s.box(518, 560, 584, 625) & (p.light < 0.62)
    dark = (p.light < 0.3) & s.boxes((0, 430, 104, 645), (270, 655, 484, 802), FENCE)
    flowers = garden & (green | bright | yellow | brick_shadow | dark | s.box(0, 430, 104, 640))
    flowers |= np.any([p.on_sheet(*shape) for shape in THICK], 0)
    flowers |= s.boxes(*FLOWERPOTS) & ((np.ptp(p.rgb, -1) > 40) & green | bright)
    flowers |= p.on_sheet(*DAISIES)
    flowers = clean(widen(flowers, 2), 3) & s.boxes(*GARDEN, *FLOWERPOTS) & ~pale & ~sky & ~street
    flowers &= ~s.box(*STREET_BUSH)
    flowers &= ~s.boxes((598, 430, 654, 802), (486, 662, 530, 802)) & ~lamp
    bench = s.box(*BENCH) & (np.abs(r - b) < 54) & (r >= g - 2) & (p.light > 0.2)
    bench = clean(bench, 3)
    roofs = s.boxes(*ROOFS) & (r > g + 44) & ~s.boxes(*CHIMNEYS)
    roofs &= ~(s.box(850, 480, 960, 560) & (s.y > s.at(ORANGE_EAVES)))
    trunk = s.box(0, 78, 130, 316) & (r > g + 6) & (p.light < 0.42) & (r > b + 8)
    slope = s.box(0, 78, 106, 440) | (
        s.box(100, 78, 412, 300) & (s.y < s.at([(100, 284), (232, 206), (380, 246)]))
    )
    plants = slope & ~sky & ~trunk & ~s.box(374, 186, 426, 268)
    plants |= s.boxes(*TREES[1:]) & (green | (p.light < 0.24) & s.box(1290, 400, 1536, 802))
    plants |= p.on_sheet((1352, 402), (1400, 350), (1536, 360), (1536, 800), (1352, 800)) & ~sky
    # The shade of the shrub on the wall goes with it.
    plants |= s.boxes((1184, 440, 1250, 690), (1276, 690, 1350, 762)) & (p.light < 0.6)
    plants = clean(widen(plants, 2), 3) & s.boxes(*TREES) & ~sky & ~lamp & ~bench & ~roofs & ~trunk
    plants |= p.on_sheet(*STREET_CROWN) | (s.box(*STREET_BUSH) & ~street)
    plants &= (
        ~s.boxes((838, 78, 1184, 943), (1210, 385, 1262, 448))
        & ~flowers
        & ~s.box(1300, 804, 1536, 943)
    )
    # Between the leaves a wall shows itself: light bricks, and white plaster.
    bricks = s.box(106, 517, 598, 740) & (p.light > 0.6) & (r > b + 30) & (r > g + 4) & (r < g + 50)
    plaster = s.box(1150, 400, 1350, 760) & (p.light > 0.6) & (np.ptp(p.rgb, -1) < 26)
    boards = s.box(106, 440, 598, 516) & (p.light < 0.24) & (np.ptp(p.rgb, -1) < 24)
    wall = clean((bricks & (b > 80)) | boards | (plaster & ~s.box(*FLOWERPOTS[0])), 3)
    # The sill of the window, and its shade.
    flowers &= ~wall & ~s.box(268, 630, 345, 650)
    plants &= ~wall
    lawn = p.on_sheet(*LAWN) & ~lamp & ~bench & (green | bright | (p.light > 0.7) | (p.light < 0.3))
    lawn &= ~plants & ~flowers
    pots = s.boxes((1180, 754, 1244, 814), (1444, 798, 1506, 842)) & (r > g + 20)

    p.set(np.ones(p.shape, bool), 'built')
    p.set(street, 'cobbles')
    left = ~street & (s.x < 722)
    p.away[:] = 6
    p.away[left] = np.interp(s.x, *LEFT_FAR)[left]
    right = ~street & (s.x > 858)
    p.away[right] = np.interp(s.x, *RIGHT_FAR)[right]
    p.away[s.box(*FAR_HOUSE) & ~street] = 6.4
    near_houses = p.on_sheet(*NEAR_HOUSES) & ~sky
    p.away[near_houses] = np.interp(s.x, *RIGHT_FAR)[near_houses]
    grey = s.box(*GREY_HOUSES) & (np.ptp(p.rgb, -1) < 40) & ~plants & ~sky
    # All that shows over the near houses and in the gap beside them, also the edge of the hill.
    grey |= s.boxes((682, 480, 850, 536), (850, 470, 945, 560), (851, 560, 862, 640))
    grey &= ~plants & ~roofs & ~sky
    grey &= ~near_houses
    p.away[grey & ~street] = 24
    # The wood on it is blue-green in the haze of the painting.
    hill = clean((g > r + 16) & (b > r + 4) & (b < g + 22), 3)
    hill &= s.box(676, 480, 945, 530) & ~near_houses & ~plants & ~roofs & ~sky
    p.set(hill, 'needle')
    p.away[hill] = 46
    p.lay_floor(street, HORIZON)
    p.lay_floor(lawn, HORIZON)
    p.set(lawn & ~pots, 'grass')
    p.set(plants, 'leaf')
    p.away[plants & (s.x < 420)] = 3.4
    p.away[plants & s.boxes(TREES[1], STREET_BUSH)] = 5
    p.away[plants & (s.x > 1180)] = 1.6
    # Leaves of the garden get yellow, and its flowers brown.
    p.set(flowers, 'leaf')
    p.set(flowers & clean(bright | yellow, 3), 'flower')
    near_fence = s.box(0, 430, 494, 802) & ~street
    p.away[near_fence & (flowers | pale)] = 1.9
    p.away[bench] = 1.35
    p.away[pots | (flowers & s.boxes(*FLOWERPOTS))] = 1.3
    p.away[lamp] = 1.22
    p.set(sky, 'sky')
    p.away[sky] = 60

    p.bare, twigs, open_, reach, ground = draw_winter(
        p, s, plants, flowers, sky, lamp | bench | (roofs & ~plants)
    )
    dry = p.has('grass')
    straw = np.where(p.light > 0.72, 0.6, p.light)[..., None] * [236, 212, 146]
    p.bare = np.where(dry[..., None], 0.14 * p.rgb + 0.86 * straw, p.bare)
    # The last leaves at the edge of the lamp and of the wall, and the dark strip where the lawn ended at the shrub.
    left = s.box(1184, 300, 1360, 812) & ~plants & ~flowers & ~lawn & (g > b + 50) & (g > r - 40)
    left &= (p.light > 0.3) & ~pots
    p.bare = np.where(left[..., None], grow(p.bare, ~left & ~sky, 8), p.bare)
    foot = s.box(1350, 792, 1536, 814) & ~bench & ~pots & (p.light < 0.3)
    p.bare = np.where(foot[..., None], [104, 88, 74], p.bare)
    ground |= foot
    p.set(open_, 'crown')
    p.set(reach & ~plants, 'twig')
    p.away[reach & ~plants] = np.where(s.x < 600, 3.4, 1.6)[reach & ~plants]
    mix_sky_edges(p, sky, plants, open_, reach)

    p.measure_mirror(street, np.zeros(p.shape, bool), lamp | flowers | plants, HORIZON)
    loose = p.has('leaf', 'crown', 'twig')
    p.sway[loose] = 0.12
    p.sway[flowers] = 0.08
    p.sway[p.has('grass')] = 0.05
    p.turn[:] = np.where(p.has('built', 'cobbles', 'sky'), 0, 1)
    set_falling(p, loose | flowers, 5)
    p.turn[flowers] *= 0.9
    # The walls behind the leaves show their own colors, also in the snow.
    behind = (
        (loose | flowers) & ~twigs & ~open_ & s.boxes((106, 300, 600, 740), (1176, 340, 1350, 812))
    )
    behind |= plants & s.boxes(TREES[1], STREET_BUSH) & ~twigs
    behind |= (loose | flowers) & s.box(1140, 640, 1176, 762)
    # The 2 walls behind the plants look to us.
    facing = p.on_sheet((106, 516), (598, 516), (598, 740), (106, 740)) | p.on_sheet(*GABLE)
    p.face[facing & ~street & ~lamp & ~sky] = 0.42
    houses = p.has('built') & ~lamp & ~bench & ~roofs & ~pots
    lay_snow(p, s, houses, plants | flowers, roofs, pale, lamp, bench, pots)
    frost_trees(p, loose, 1.1, p.bare)
    frost_trees(p, flowers | p.has('grass'), 1.2, p.bare, more=0.03)
    # Snow lies on the upper side of a bough, and not on a trunk.
    boughs = twigs | trunk
    p.snow_late[boughs] = np.where(boughs & ~np.roll(boughs, 2, 0), -0.25, 2)[boughs]
    frost_trees(p, hill, 1)
    p.snow_late[behind] = 2
    p.snow_late[behind & p.on_sheet(*FAR_ROOF)] = -0.3
    soil = flowers & s.box(270, 720, 494, 802) & (p.bare @ GREY < 120)
    p.snow_late[soil] = -0.15
    p.snow_late[p.has('grass')] = -0.4
    p.snow_late[ground] = -0.7
    # The painted shadows on the street get as white as the rest of it.
    p.snow_late[street & (blur(p.light, 4) < 0.4)] = -0.4
    set_night(p, s, flowers | plants | lamp)


def mix_sky_edges(p, sky, plants, open_, reach):
    """The wind reads the colors between 2 pixels: the sky beside a twig has the color of bark, and beside a leaf that of leaves."""
    solid = p.has('leaf', 'twig') & ~open_
    beside = widen(solid, 3) & (sky | open_) & ~reach
    p.bare = np.where(beside[..., None], grow(p.bare, solid, 4), p.bare)
    near = sky & widen(plants, 3) | (reach & sky)
    p.rgb = np.where(near[..., None], grow(p.rgb, ~(sky | reach), 14), p.rgb)


def lay_snow(p, s, houses, green, roofs, fence, lamp, bench, pots):
    """Snow lies on the roofs, the ledges, the fences and the bench, and not on a wall. green: the plants. The wall goes on behind
    them, so it has no ledge there."""
    keep_snow_off(p, houses | green, 2)
    p.snow_late[roofs] = -0.4
    chimneys = s.boxes(*CHIMNEYS) & houses
    p.snow_late[chimneys] = 2
    for left, top, right, _ in CHIMNEYS:
        p.snow_late[houses & s.box(left, top, right, top + 5)] = -0.2
    # Light sills and heads of the windows, and the rail of the black fence.
    for left, top, right in SILLS:
        p.snow_late[houses & s.box(left, top, right, top + 4)] = -0.1
    rail = s.at([(485, 664), (600, 639)])
    p.snow_late[houses & (s.x > 485) & (s.x < 599) & (s.y > rail - 3) & (s.y < rail + 6)] = -0.3
    for thin in (fence, lamp, pots):
        keep_snow_off(p, thin, 3)
    p.snow_late[houses & s.box(0, 712, 278, 724)] = -0.1
    p.snow_late[lamp & s.box(1230, 276, 1298, 322)] = 2
    p.snow_late[lamp & ~narrow(lamp, 3) & s.box(1230, 296, 1298, 326)] = -0.05
    keep_snow_off(p, bench, 3)
    p.snow_late[bench & p.on_sheet((1312, 742), (1360, 736), (1440, 752), (1412, 770))] = -0.4
    p.snow_late[
        houses & (s.x > 650) & (s.x < 945) & (s.y < 590) & (p.away > 20) & (p.light < 0.6)
    ] = 0


# The upper edges of the windows and of the ledge between the boards and the bricks: left, row, right.
SILLS = [
    *((206, 355, 303), (206, 455, 303), (411, 355, 508), (411, 455, 508), (238, 533, 338)),
    *((262, 635, 338), (106, 507, 596), (1212, 439, 1262), (1216, 390, 1258)),
]


def set_night(p, s, hidden):
    """The light in the homes, and in the 3 lamps."""
    clear = np.zeros(p.shape, bool)
    set_lights(p, LIGHTS['buildings'], hidden, seed=10, frames=clear, deep=0.35)
    for lamp, (wide, high) in zip(LIGHTS['lamps'], [(12, 18), (11, 18), (21, 27)], strict=True):
        own = (np.abs(s.x - lamp['x']) < wide) & (np.abs(s.y - lamp['y']) < high)
        light_up(
            p, own & ~p.has('sky') & ((p.light > 0.5) | is_sky(p.rgb, 60)), ALWAYS, 0.5, 0.36, 1
        )
