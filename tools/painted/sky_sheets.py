"""The clouds and the gulls, the same for every painted view (see cut-view.py). A cloud has 5 tones from dark to light,
and a gull 4 parts: the engine gives them their colors."""

SHEET = '6-sky.png'

# name: box in sheet pixels, sheet pixels for one pixel of the 640 grid.
CLOUDS = {
    'cloudTower': ((47, 40, 960, 350), 4.2),
    'cloudRagged': ((1021, 144, 1485, 350), 4),
    'streakLong': ((40, 457, 636, 545), 3.8),
    'streakMiddle': ((687, 460, 1104, 527), 3.8),
    'streakShort': ((1160, 476, 1490, 536), 3.8),
    'cloudSoft': ((176, 596, 479, 726), 3.6),
    'cloudLow': ((692, 613, 951, 727), 3.6),
    'cloudTiny': ((1165, 638, 1344, 718), 3.6),
}
# The lightness in Lab where the next tone begins.
CLOUD_STEPS = [79, 87, 93, 97.5]

# The 6 pictures of a wing beat, by the middle of each. The body stays at one spot of its box.
GULL_MIDDLES = (166, 409, 650, 893, 1134, 1380)
GULLS = {f'gull{i + 1}': (x - 92, 806, x + 94, 998) for i, x in enumerate(GULL_MIDDLES)}
GULL_CELL = 11.5


# The clouds of a view that is one whole painting, as sprites for its smoke, dust and spray (see make-whole.py).
def pick_clouds(*names):
    return {name: (SHEET, *CLOUDS[name]) for name in names}
