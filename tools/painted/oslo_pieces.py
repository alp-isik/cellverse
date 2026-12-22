"""The moving things of Oslo on their sheet (pieces.png), for all its views (see make-whole.py). At its size 1, each one is
1 unit for 0.2 m."""

SHEET = 'pieces.png'
ALL = {
    'ferryLeft': (SHEET, (15, 20, 750, 285), 2.8),
    'ferryRight': (SHEET, (785, 20, 1525, 285), 2.8),
    'islandBoatLeft': (SHEET, (25, 310, 445, 482), 3.16),
    'islandBoatRight': (SHEET, (495, 310, 915, 482), 3.16),
    'tram': (SHEET, (955, 330, 1518, 472), 3.2),
    'sail': (SHEET, (35, 748, 285, 1000), 4.5),
    'flag': (SHEET, (312, 820, 490, 962), 8, 1.4),
    'oldSail': (SHEET, (525, 748, 798, 1000), 5),
    'motorboat': (SHEET, (838, 905, 1100, 985), 8),
}
# The flag hangs on its pole, and a sail turns around its mast.
MIDDLES = {'flag': 320, 'sail': 162, 'oldSail': 679}
GREEN_SPRITES = ()


def pick(*names):
    """The pieces that a view shows: each one more makes it slower to load."""
    return {name: ALL[name] for name in names}
