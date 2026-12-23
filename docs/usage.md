# How to use it

The title, the menu, the keys and the values in the address. What the app shows: [features.md](features.md).

## The title

The time stands in the lower left corner, and under it the place and the weather. When a scene comes, its name takes the line of the place for 8 seconds. The first move, tap or key after a rest brings it back. Point at the time, tap it or Tab to it, and the seconds show. Click the place, with the small magnifier, to search a city. **Go to my location** in that box does the same as the round button. At a place with no painting of its own or of its land, the title says "No postcard of Berlin yet. This is its real sky." Beside the weather, or over the time on a small screen, stands at most one more line, and only when it has something to say.

The page opens on the globe until it knows your location. The very first time, a line at the top says how to go to a city. It goes with your first press or key, and never comes back. After **Go to my location** it opens on the scene there.

## The round buttons

They stand in the lower right corner, always in this order:

- **The arrows** go through the scenes of a place that has more than one, like Oslo. A swipe does the same on a phone. Your choice stays until you go to another place, press Back to now or load the page again.
- **Go to my location** shows your own place, and is lit when you are there. The first time, the browser asks for the location. When it gives none, a line at the top says why, with a button for the city search.
- **Up to the globe**, and from there down to the place.
- **Sound** of the place. It is off at every start.
- **Menu**

After 5 quiet seconds they and the mouse arrow fade out, and a move, a tap or a key brings them back. A tap on a button that has faded out presses it too.

## The menu

A click on the picture or Escape closes it, and it closes by itself after 15 quiet seconds. While you read in More or About, that takes 3 minutes. One page shows the world as you want it. What you pick there is not saved: a page that loads again shows now. From top to bottom:

- **Back to now** shows when anything is changed. It takes back the scene, the time, the season and the weather at once. While the menu is closed, a small yellow **Not now · Back to now** stands in the title when the hour, the season or the weather is a picked one. It does the same. A city out of the search starts at now by itself. A city on the globe or in the menu keeps what you picked.
- **The scene:** small pictures of the scenes of the place, then the other cities with paintings, then the other landscapes. The words over them, the wheel, a finger and the arrow keys go through them.
- **The time:** Now, Dawn, Day, Dusk and Night, or drag the sun along the line of the day. It is a loop: past midnight comes the next day.
- **The season** moves the date to its middle. A place has only the seasons it really has.
- **The weather:** Now is the real one, also when you pick another season or hour. The others are those that can happen at the place. Snow is there only in the months when it falls.
- **More** has the speed of the time, the tour through the seasons and scenes, the quality of the paintings (Fine or Pixel), 24 h, 12 h or Auto, the keys, and About with the sources. Auto takes the time format and the units of the country of your time zone.

The globe has no season and no weather. Drag to turn the Earth, and click a city to fly down to it. The cities with paintings of their own have a point and a name. A click on other land opens nothing, and a line at the top says so: search a place there for its time and weather. The ring stands on the place that you came from, also a searched one, and a click on it goes back down. The mouse wheel, 2 fingers on a touchpad or a spread of 2 fingers on a phone zoom to the point you are at. As near as it goes, it stops: rest for a moment there, and scroll on to go down into the city near the mouse. Ctrl and the wheel stay the zoom of the browser.

Back to now turns the globe back to your place, and shows all of it.

**Share**, at the foot of the menu, gives a link to the city or the place that shows: a phone opens its list of apps, a computer copies it. The link shows the place as it is now, not what you picked. At your own place it is only the link to the page, so it never says where you are.

## The keys

| Key             | What it does                                                                                     |
| --------------- | ------------------------------------------------------------------------------------------------ |
| H, Escape       | H opens and closes the menu. Escape closes the menu, the search and the line about your location |
| G               | The globe, or back                                                                               |
| N, P            | The next scene, the one before (not on the globe)                                                |
| Left, Right     | 1 hour back or on                                                                                |
| Up, Down        | The weather (not on the globe)                                                                   |
| Shift + arrow   | Turns the globe by 15 degrees, and by less from close up                                         |
| +, -            | Zooms the globe                                                                                  |
| 0, Space        | Back to now, Pause                                                                               |
| A               | The sound on or off                                                                              |
| 1 to 4, T       | Spring, summer, autumn, winter, and the tour (not on the globe)                                  |
| On the day line | Left and Right 1 minute, Page Up and Page Down 1 hour, Home and End the day's ends               |

They can be turned off behind More, and never work while you type in the search.

The Back of the browser or the phone closes the open menu or search first, then goes from the scene up to the globe, and the next one leaves the page.

## Values in the address

They work together, like `?city=Oslo&season=winter&hour=23&weather=snow`. A link of **Share** also says where the city is, like `?city=Paris&near=33.66,-95.56` for the one in Texas. The screenshot tool has [a few more](../tools/screenshots/README.md).

| Value                             | What it shows                                                                                                                                                                                                                                                                                                                                                                                                 |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `?city=Tokyo`                     | A city. A line at the top says when the answer is slow. When none is found, the search opens and says so                                                                                                                                                                                                                                                                                                      |
| `?view=fjord`                     | One painting at every place: `lake`, `fjord`, `forest`, `beach`, `harbour`, `valley`, `savanna`, `rice`, `hills`, `rainforest`, `desert`, `steppe`, `highland`, `tundra`, `sky`, or a scene of a city: `thames`, `primrose`, `ekeberg`, `akerbrygge`, `bjorvika`, `karljohan`, `holmenkollen`, `damstredet`, `sognsvann`, `dyna`, `akerselva`, `zojoji`, `goldenhorn`, `camoens`, `centralpark`, `bluespoint` |
| `?season=winter`                  | `spring`, `summer`, `autumn` or `winter`                                                                                                                                                                                                                                                                                                                                                                      |
| `?hour=6.5`                       | Today at 06:30                                                                                                                                                                                                                                                                                                                                                                                                |
| `?weather=snow`                   | `clear`, `cloudy`, `overcast`, `fog`, `rain`, `snow`, `storm`, `hail`, or a [code of the weather service](https://open-meteo.com/en/docs) with its own amount: `51` drizzle, `65` heavy rain, `75` heavy snow                                                                                                                                                                                                 |
| `?temperature=-3`, `?clouds=80`   | With `?weather=`: the temperature, and how much of the sky low clouds cover                                                                                                                                                                                                                                                                                                                                   |
| `?wind=39`, `?windfrom=270`       | A wind in km/h, and where it comes from. Sand flies in the desert from about 30 on                                                                                                                                                                                                                                                                                                                            |
| `?waves=0.1`                      | How open the sea is, from 0 (a fjord) to 1 (an ocean)                                                                                                                                                                                                                                                                                                                                                         |
| `?climate=wet`, `?land=flat`      | A test climate (`mild`, `tropical`, `wet`, `wetdry`, `drysummer`, `amazon`, `desert`, `steppe`, `coldsteppe`, `polar`) and test land (`flat`, `hills`, `steep`, `river`)                                                                                                                                                                                                                                      |
| `?tour=slow`                      | The tour: `slow`, `fast` or `paused`                                                                                                                                                                                                                                                                                                                                                                          |
| `?globe`                          | The globe                                                                                                                                                                                                                                                                                                                                                                                                     |
| `?quality=pixel`, `?quality=fine` | How fine the paintings are                                                                                                                                                                                                                                                                                                                                                                                    |
| `?art=fine`                       | Waits for the fine art, and shows no small copy of it before                                                                                                                                                                                                                                                                                                                                                  |
| `?menu=off`                       | No menu and no buttons                                                                                                                                                                                                                                                                                                                                                                                        |
| `?life=all`                       | Also the people and animals that rest for now                                                                                                                                                                                                                                                                                                                                                                 |
| `?icons`                          | All weather icons                                                                                                                                                                                                                                                                                                                                                                                             |
| `?scene=harbour`                  | A scene of the season at a place that has more than one                                                                                                                                                                                                                                                                                                                                                       |
