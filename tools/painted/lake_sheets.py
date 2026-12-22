"""The sheets of the lake park, and what is cut from them (see cut-view.py)."""

FAR = '1-far-layers.png'
NEAR = '2-near-layers.png'
BANK = '3-bank-true-size.png'
ANIMALS = '4-dog-duck-lamp.png'
WINTER = '5-bare-trees.png'
# The sheets with green things on them: grass, leaves.
GREEN_SHEETS = {FAR, NEAR, BANK}

# name: sheet, box in sheet pixels, sheet pixels for one pixel of the 640 grid, group. The pieces of a group share a
# palette. The full-width strips are 1536 wide and need 2.4. The single things use the size that fits the people.
PIECES = {
    'mountains': (FAR, (0, 40, 1536, 289), 2.4, 'mountains'),
    'shore': (FAR, (0, 340, 1536, 515), 2.4, 'shore'),
    'bank': (BANK, (0, 50, 1536, 321), 2.4, 'bank'),
    'cattails': (BANK, (704, 396, 834, 512), 5.2, 'reeds'),
    'reeds': (BANK, (1144, 446, 1312, 512), 5.2, 'reeds'),
    'birch': (NEAR, (15, 15, 500, 479), 3.0, 'birch'),
    'youngTree': (NEAR, (830, 250, 1025, 479), 3.2, 'youngTree'),
    'spruce': (NEAR, (520, 15, 800, 479), 2.9, 'spruce'),
    'jetty': (NEAR, (1070, 255, 1490, 480), 4.0, 'jetty'),
    'plantsLeft': (NEAR, (118, 790, 715, 996), 4.3, 'front'),
    'plantsRight': (NEAR, (865, 810, 1420, 996), 4.3, 'front'),
    'birchBare': (WINTER, (40, 20, 769, 717), 4.5, 'bareTrees'),
    'youngTreeBare': (WINTER, (860, 372, 1153, 717), 4.8, 'bareTrees'),
    'plantsLeftDry': (WINTER, (40, 763, 757, 1010), 5.16, 'frontDry'),
    'plantsRightDry': (WINTER, (830, 787, 1496, 1010), 5.16, 'frontDry'),
    'bench': (BANK, (252, 448, 380, 513), 3.4, 'things'),
    'lamp': (ANIMALS, (1253, 664, 1331, 992), 4.9, 'things'),
    'drake': (ANIMALS, (117, 740, 510, 916), 26, 'animals'),
    'duck': (ANIMALS, (630, 748, 1014, 916), 26, 'animals'),
}
# How much paint makes a pixel, where it is not half of it: thin twigs need less, or they break.
SHARES = {
    'birchBare': 0.4,
    'youngTreeBare': 0.36,
    'plantsLeftDry': 0.45,
    'plantsRightDry': 0.45,
}
# A bare tree and withered plants lie under their summer piece, so they get its size to the pixel.
SAME_SIZE = {
    'birchBare': 'birch',
    'youngTreeBare': 'youngTree',
    'plantsLeftDry': 'plantsLeft',
    'plantsRightDry': 'plantsRight',
}
WATER = (FAR, (0, 580, 1536, 783), 2.4)
# The strips from edge to edge, with columns past both edges, in pixels of the 640 grid.
SPARE = {'mountains': 32, 'shore': 32, 'water': 48, 'bank': 48}
# Groups of dry wood and straw, and groups that keep their painted colors.
DRY_GROUPS = {'bareTrees', 'frontDry'}
AS_PAINTED_GROUPS = {'animals', 'things'}
# The piece with the walk path.
PATH_PIECE = 'bank'
