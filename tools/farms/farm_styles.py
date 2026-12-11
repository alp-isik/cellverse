# The colors of each farm style, by the roles of the letters in farm_pictures.py. Which place gets
# which style is in src/background/places/farms.js (FARM_STYLE_TABLE).
# house: the colors of the farm house. houseWalls: the wall colors a house can have (L lit gable,
# W long side, S shade, E corner board); each farm picks one. barn: the colors of the barn.
# barnKind: "barn" (a pitched roof) or "gambrel" (the American barn roof). silo: the colors of a silo
# next to the barn, or None for no silo. hasShutters: the house has shutters (G); without them, G
# takes the wall color.

# The dark roofs of the north, and slate in the west.
DARK_ROOF = {'V': '#2a2626', 'Q': '#6a6460', 'R': '#46403e', 'K': '#2a2626'}
SLATE_ROOF = {'V': '#34383e', 'Q': '#7a8290', 'R': '#565e6a', 'K': '#34383e'}
TERRACOTTA_ROOF = {'V': '#7e3420', 'Q': '#d47a4e', 'R': '#b85a34', 'K': '#7e3420'}
TIN_ROOF = {'V': '#5c6064', 'Q': '#c4c8cc', 'R': '#969aa0', 'K': '#5c6064'}
TILE_ROOF = {'V': '#5e3022', 'Q': '#c07a5c', 'R': '#9c5a40', 'K': '#5e3022'}
ASIAN_ROOF = {'V': '#2a323c', 'Q': '#6a7684', 'R': '#4a5664', 'K': '#2a323c'}

WHITE_TRIM = '#f6f2e8'
STONE = '#7a766e'

FARM_STYLES = {
    # Norway, Sweden, Denmark, Finland: a white, yellow or red house with white corner boards, and the
    # red barn with white trims, white edges on the gable and a cross on each door.
    'nordic': {
        'house': dict(DARK_ROOF, T=WHITE_TRIM, w='#2e3a48', D='#4a5a6a', C='#3a3634', F=STONE),
        'houseWalls': [
            {'L': '#fbf8f0', 'W': '#e8e2d4', 'S': '#a8a094', 'E': '#fbf8f0'},
            {'L': '#f0d27c', 'W': '#dcb85a', 'S': '#9a7c38', 'E': WHITE_TRIM},
            {'L': '#c0503a', 'W': '#a03a28', 'S': '#6a2418', 'E': WHITE_TRIM},
        ],
        'barn': dict(
            DARK_ROOF,
            L='#b8452f',
            W='#9a3424',
            S='#6a2218',
            E=WHITE_TRIM,
            T=WHITE_TRIM,
            V=WHITE_TRIM,
            w='#2e3a48',
            H='#5a2418',
            F=STONE,
        ),
        'barnKind': 'barn',
        'silo': None,
        'hasShutters': False,
    },
    # Britain, France, Germany and their neighbours: a house of cream render, grey stone or red brick
    # under a slate roof, with grey-green shutters, and a timber barn.
    'western': {
        'house': dict(
            SLATE_ROOF,
            T=WHITE_TRIM,
            w='#2e3640',
            D='#3a4a3a',
            C='#8a5a48',
            F='#6e6a64',
            G='#5a7a6a',
        ),
        'houseWalls': [
            {'L': '#eee2c8', 'W': '#d8c8a8', 'S': '#9e8e72', 'E': '#eee2c8'},
            {'L': '#c8c4ba', 'W': '#aeaaa0', 'S': '#74706a', 'E': '#c8c4ba'},
            {'L': '#c06a50', 'W': '#a4563e', 'S': '#6a3424', 'E': '#c06a50'},
        ],
        'barn': dict(
            SLATE_ROOF,
            L='#8a6a4c',
            W='#6e5238',
            S='#46321f',
            E='#8a6a4c',
            T='#a88a66',
            w='#2e3640',
            H='#3a2a1e',
            F='#6e6a64',
        ),
        'barnKind': 'barn',
        'silo': None,
        'hasShutters': True,
    },
    # Italy, Spain, Greece, Turkey and the Middle East: an ochre, white or salmon house under red
    # tiles, with green shutters, and a stone barn.
    'southern': {
        'house': dict(
            TERRACOTTA_ROOF,
            T='#f4efe4',
            w='#3a3430',
            D='#5a3a24',
            C='#c8a87a',
            F='#9a8a70',
            G='#4e7a4a',
        ),
        'houseWalls': [
            {'L': '#f4dca8', 'W': '#e2c286', 'S': '#a8885a', 'E': '#f4dca8'},
            {'L': '#fbf6ec', 'W': '#ece4d4', 'S': '#b0a690', 'E': '#fbf6ec'},
            {'L': '#f2c4a8', 'W': '#e0a888', 'S': '#a8765a', 'E': '#f2c4a8'},
        ],
        'barn': dict(
            TERRACOTTA_ROOF,
            L='#e0d0ac',
            W='#c8b48a',
            S='#8a7856',
            E='#e0d0ac',
            T='#e8dcc0',
            w='#3a3430',
            H='#4a3626',
            F='#9a8a70',
        ),
        'barnKind': 'barn',
        'silo': None,
        'hasShutters': True,
    },
    # Poland to Russia: a painted wooden house, blue, green or ochre, with white trims under a tin roof,
    # and a barn of grey weathered boards.
    'eastern': {
        'house': dict(
            TIN_ROOF, T=WHITE_TRIM, V=WHITE_TRIM, w='#2e3a48', D='#5a4430', C='#8a5a48', F=STONE
        ),
        'houseWalls': [
            {'L': '#8fb0c8', 'W': '#7096b0', 'S': '#4a6a82', 'E': WHITE_TRIM},
            {'L': '#a4c08e', 'W': '#86a670', 'S': '#5a7448', 'E': WHITE_TRIM},
            {'L': '#e8c470', 'W': '#d0a850', 'S': '#8e7032', 'E': WHITE_TRIM},
        ],
        'barn': dict(
            TIN_ROOF,
            L='#a8988a',
            W='#8a7a68',
            S='#5a4c3e',
            E='#a8988a',
            T='#b8ab9c',
            w='#2e3a48',
            H='#4a3c2e',
            F=STONE,
        ),
        'barnKind': 'barn',
        'silo': None,
        'hasShutters': False,
    },
    # The United States and Canada: a white clapboard house with black shutters and a red door, the red
    # gambrel barn with white trims, and a metal silo.
    'american': {
        'house': dict(
            DARK_ROOF, T=WHITE_TRIM, w='#2e3640', D='#8a2a22', C='#8a4a3a', F='#7a7672', G='#2a2e34'
        ),
        'houseWalls': [
            {'L': '#fbf8f2', 'W': '#ece8e0', 'S': '#aeaaa2', 'E': '#fbf8f2'},
            {'L': '#e8ecef', 'W': '#cfd6dc', 'S': '#8e989f', 'E': WHITE_TRIM},
        ],
        'barn': dict(
            DARK_ROOF,
            L='#c0472f',
            W='#a03222',
            S='#6a2018',
            E=WHITE_TRIM,
            T=WHITE_TRIM,
            V=WHITE_TRIM,
            w='#2e3640',
            H='#5a1e16',
            F='#7a7672',
        ),
        'barnKind': 'gambrel',
        'silo': {'X': '#b8bcc0', 'Y': '#dce0e4', 'Z': '#7e8288', 'O': '#9a9ea4'},
        'hasShutters': True,
    },
    # Japan, Korea and China: white plaster in dark timber frames under a blue-grey tile roof, with
    # paper windows, and a barn of dark wood.
    'eastAsian': {
        'house': dict(ASIAN_ROOF, T='#4a3a2e', w='#d8ccb0', D='#4a3a2e', C='#6a5a4e', F='#6e6a64'),
        'houseWalls': [
            {'L': '#f2ece0', 'W': '#e4dccc', 'S': '#a49a88', 'E': '#4a3a2e'},
        ],
        'barn': dict(
            ASIAN_ROOF,
            L='#7a6450',
            W='#5e4a36',
            S='#3a2c1e',
            E='#4a3a2e',
            T='#8a7460',
            w='#d8ccb0',
            H='#36281c',
            F='#6e6a64',
        ),
        'barnKind': 'barn',
        'silo': None,
        'hasShutters': False,
    },
    # Everywhere else: a cream house under red-brown tiles, and a grey-brown barn.
    'general': {
        'house': dict(TILE_ROOF, T=WHITE_TRIM, w='#2e3640', D='#5a3a2a', C='#8a5a48', F=STONE),
        'houseWalls': [
            {'L': '#f0e4cc', 'W': '#dccca8', 'S': '#a08e6c', 'E': '#f0e4cc'},
            {'L': '#f6f0e4', 'W': '#e4dccc', 'S': '#a8a090', 'E': '#f6f0e4'},
        ],
        'barn': dict(
            TILE_ROOF,
            L='#9a8a76',
            W='#7e6e5c',
            S='#54483a',
            E='#9a8a76',
            T='#b0a290',
            w='#2e3640',
            H='#3e3226',
            F=STONE,
        ),
        'barnKind': 'barn',
        'silo': None,
        'hasShutters': False,
    },
}
