# How to use it

The title, the menu, the keys and the values in the address. What the app shows: [features.md](features.md).

## The title

The place, the time and the weather stand in the lower left corner, like the caption of a postcard. When a scene comes, its name shows over them for 8 seconds, and a move, a tap or a key brings it back. Point at the time, tap it or Tab to it, and the seconds show. Click the place to search a city. **Go to my location** in that box goes back to your own place, and asks the browser for the location the first time.

A first visit opens on the globe. The next ones open on the scene.

## The menu

The round button in the lower right corner opens it. A click on the picture or Escape closes it, and it closes by itself after 15 seconds. After 5 quiet seconds the buttons and the mouse arrow fade out, and a move, a tap or a key brings them back.

Beside it, the sound button turns the sound of the place on and off. It is off at every start. The globe button goes out to the globe and back. A city with more than one painting, like Oslo, has 2 arrows for its scenes, or a swipe on a phone. Your choice stays until you go to another place or load the page again.

- **Globe and Scene** switch the view, and share the rows of the time:
  - **Time:** Now goes back to the real time and season. Dawn, Day, Dusk and Night jump there, or drag the sun along the line of the day. It is a loop: past midnight comes the next day.
  - **Speed:** Pause, real time, 1 minute, 10 minutes or 1 hour in a second. The whole world follows it.
  - **Season** (scene only): moves the date to the middle of that season. A place has only the seasons it really has. Dots under a season are its scenes.
  - **Tour** (scene only): goes through all seasons, 20 seconds each, or 5.
  - **Sky** (scene only): Real, or a weather that can happen at the place.
- **Mode:** the display modes (Pixel, Mosaic, ASCII, Dots, Braille) with the size of their cells, the quality of the paintings (Fine or Pixel), and the camera (still, or a slow drift).
- **Settings:** 24 h, 12 h or Auto, the keys, and About with the sources. Auto takes the time format and the units of the country of your time zone.

On the globe, drag to turn the Earth, and click a city to fly down to it. Now turns it back to your place.

## The keys

| Key             | What it does                                                                       |
| --------------- | ---------------------------------------------------------------------------------- |
| H, Escape       | H opens and closes the menu, Escape closes it                                      |
| G               | The globe, or back                                                                 |
| S, M, O, I      | Opens Scene, Mode, Settings, About                                                 |
| Left, Right     | 1 hour back or on. In the Mode tab: the size of the cells                          |
| Up, Down        | In the Scene tab: the weather. In the Mode tab: the mode                           |
| Shift + arrow   | Turns the globe by 15 degrees                                                      |
| 0, Space        | Now, Pause                                                                         |
| A               | The sound on or off                                                                |
| 1 to 4, T       | Spring, summer, autumn, winter, and the tour (not on the globe)                    |
| On the day line | Left and Right 1 minute, Page Up and Page Down 1 hour, Home and End the day's ends |

They can be turned off in Settings, and never work while you type in the search.

## Values in the address

They work together, like `?city=Oslo&season=winter&hour=23&weather=snow`. The screenshot tool has [a few more](../tools/screenshots/README.md).

| Value                                          | What it shows                                                                                                                                                                                                                                                                                                                                 |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `?city=Tokyo`                                  | A city                                                                                                                                                                                                                                                                                                                                        |
| `?view=fjord`                                  | One painting at every place: `lake`, `fjord`, `forest`, `beach`, `harbour`, `valley`, `savanna`, `rice`, `hills`, `rainforest`, `desert`, `steppe`, `highland`, `tundra`, `sky`, or a scene of a city: `thames`, `primrose`, `ekeberg`, `akerbrygge`, `bjorvika`, `karljohan`, `holmenkollen`, `damstredet`, `sognsvann`, `dyna`, `akerselva` |
| `?season=winter`                               | `spring`, `summer`, `autumn` or `winter`                                                                                                                                                                                                                                                                                                      |
| `?hour=6.5`                                    | Today at 06:30                                                                                                                                                                                                                                                                                                                                |
| `?weather=snow`                                | `clear`, `cloudy`, `overcast`, `fog`, `rain`, `snow`, `storm`, `hail`, or a [code of the weather service](https://open-meteo.com/en/docs) with its own amount: `51` drizzle, `65` heavy rain, `75` heavy snow                                                                                                                                 |
| `?temperature=-3`, `?clouds=80`                | With `?weather=`: the temperature, and how much of the sky low clouds cover                                                                                                                                                                                                                                                                   |
| `?wind=39`, `?windfrom=270`                    | A wind in km/h, and where it comes from. Sand flies in the desert from about 30 on                                                                                                                                                                                                                                                            |
| `?waves=0.1`                                   | How open the sea is, from 0 (a fjord) to 1 (an ocean)                                                                                                                                                                                                                                                                                         |
| `?climate=wet`, `?land=flat`                   | A test climate (`mild`, `tropical`, `wet`, `wetdry`, `drysummer`, `amazon`, `desert`, `steppe`, `coldsteppe`, `polar`) and test land (`flat`, `hills`, `steep`, `river`)                                                                                                                                                                      |
| `?tour=slow`                                   | The tour: `slow`, `fast` or `paused`                                                                                                                                                                                                                                                                                                          |
| `?globe`                                       | The globe                                                                                                                                                                                                                                                                                                                                     |
| `?quality=pixel`, `?camera=drift`              | The quality and the camera of the paintings                                                                                                                                                                                                                                                                                                   |
| `?menu=off`                                    | No menu and no button                                                                                                                                                                                                                                                                                                                         |
| `?life=all`                                    | Also the people and animals that rest for now                                                                                                                                                                                                                                                                                                 |
| `?icons`, `?favicon`                           | All weather icons, and the tab icons                                                                                                                                                                                                                                                                                                          |
| `?painted=off`, `?scene=harbour`, `?frame=off` | The drawn world: its scenes in place of the paintings, one of its scenes, and no dark plants in the corners                                                                                                                                                                                                                                   |
| `?mode=ascii&cell=3`                           | A display mode: `pixel`, `mosaic`, `ascii`, `dots` or `braille`, with cells of 1 to 3 pixels                                                                                                                                                                                                                                                  |
