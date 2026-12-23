"""The lights of the big houses at the Golden Horn in Istanbul, as one sees them in the painting (see city_windows.py). The rose house,
the tower of glass and the old stone tower are dark at night."""

from city_windows import ALWAYS, HALL, Wall, steps

# The long inn: its arched windows, and the doors under them.
INN = [
    Wall(HALL, steps(554, 9.5, 6, 17), [(622, 635)], snaps=1),
    Wall(HALL, steps(561.5, 24.6, 10, 7), [(641, 656)], snaps=1),
]
# The pier house has 12 panes of glass.
PIER = [Wall(HALL, steps(311, 33.1, 26, 12), [(682, 700)], cool=0.25, snaps=1)]
# The windows around the foot of the big dome of the Süleymaniye, the 3 in the arch under it, and the ones of the Rüstem Pasha Mosque.
SULEYMANIYE = [
    Wall(
        ALWAYS,
        [
            *((956, 958.5), (961, 963.5), (969.5, 972), (981, 984.5), (992, 994), (996.5, 999)),
            *((1004.5, 1009), (1017, 1021), (1024.5, 1030), (1036, 1040)),
        ],
        [(351, 362)],
        snaps=1,
    ),
    Wall(ALWAYS, [(993, 997), (1002, 1007), (1012, 1015)], [(379, 388)], snaps=1),
]
RUSTEM = [Wall(ALWAYS, steps(457, 6.75, 3.4, 13), [(527, 539)], snaps=1)]
WALLS = [*INN, *PIER, *SULEYMANIYE, *RUSTEM]
