# Plan

**Goal:** a calm window on the entire world, like a screensaver: clean camera views, a clock and the weather, and nothing in the way. You open it, and you are somewhere else on Earth, right now.

What was decided, and why: [docs/decisions.md](docs/decisions.md).

## Now

1. **Another look at the cameras that lay in clouds or fog,** on a clear day: [the list](#cameras-to-look-at-again).
2. **More cameras of the world.** The mainland of Africa has hardly any. What comes in: [the rule](docs/decisions.md#which-cameras-come-in). One camera is one entry in a file of `src/cameras/world/`. A source with many cameras gets its own folder, as Finland and foto-webcam.eu have. The numbers stand in `src/cameras/counts.json`.
3. **More live video without YouTube:** cameras with an open stream of their own (HLS) that a page may play. A camera takes it as `video`.
4. **The live video of the space station** (`1NnJYU17ulc`). It has no fixed place, so it needs a dot that moves.
5. **A test on a real phone, in Safari and in Firefox,** now that the app is online.

## Next

- Some pictures of Oregon come from a county or a city, not from the state. Look if they may show, as for the partners in British Columbia.
- The cameras of Singapore were picked at night: a look by day, at bad lenses and at homes close by.
- Famous places and city views, where an open camera has them.
- Good right now: sunrise, fresh snow, northern lights.
- Rain on the globe.
- The last 24 hours of a camera as a short film.

## Cameras to look at again

They lay in clouds or fog, or were down, on 2026-12-25.

**foto-webcam.eu,** at `foto-webcam.eu/webcam/<name>/`:

- Austria, peaks and glaciers: `gjaidstein`, `simonyhuette`, `lucknerhaus`, `adlersruhe`, `freiwandeck`, `oberwalderhuette`, `sonnblick`, `kleinfleisskees`, `goldbergkees2`, `hintereisferner1`, `jamtalferner`, `russkopf`, `bremerhuette`, `braunschweigerhuette`, `bockkogel`, `wannenkogel`, `sulzkogel`, `tuxertal`, `tristner`, `gamshuette`, `kreuzspitze`, `ederplan`, `auernig`, `polinik`, `dobratsch`, `hochkoenig`, `asitz`, `wilder-kaiser`, `pendling-ost`, `diedamskopf`, `ruefikopf`, `innsbruck`, `traunstein`, `hieflau`, `hochkar`, `sarstein`, `grimming`, `wallackhaus-nord`.
- Austria, lakes and valleys: `schlegeis`, `mooserboden`, `wasserfallboden`, `rudolfshuette`, `hochleckenhaus`, `saalfelden`, `krakau`, `hopfgarten`, `tannheimertal`, `hotel-berghaus`, `sonnblickbasis`.
- Germany: `zugspitze`, `zugspitze-ost`, `meilerhuette`, `wank`, `nebelhorn`, `herzogstand`, `kochelsee`, `funtensee`, `funtenseetauern`, `jenner-ost`, `stoehrhaus`, `windbeutelbaron`, `salzburg`, `hochstaufen`, `kampenwand`, `wendelstein-ost`, `marquartstein`, `schleching`, `samerberg`, `unterammergau`, `jachenau`, `hochblauen`, `buchkopfturm`.
- Italy and Switzerland: `kalterersee`, `becherhaus`, `langenferner`, `rieserferner`, `kronplatz`, `pizol`, `hoherkasten`.
- Down on that day: `grossvenediger`, `kuersingerhuette`, `goldbergkees`, `tisenjoch`, `hochries`, `rheinschlucht`, `huaraz` (Peru).

**The roads of Finland:** Savonlinna, Ratapiha `C0651008`, Eno, Uimaharju `C0851708`, Kuopio, Jännevirran silta `C0858708`, Paltamo, Kivesvaara `C1251106`, Sotkamo, Vuokatti `C1255007`, Kitka `C1260108`, Kuhmo, Saunajärvi `C1262607`, Kolari, Äkäslompolo `C1450108`, Sodankylä, Postojoki `C1450707`, Posio, Pernu `C1451107`, Muonio, Äkäsjärvi `C1451508`, Livojärvi `C1452508`, Enontekiö, Leppäjärvi `C1453208`, Sodankylä, Porttipahta `C1454006`, Kemi, Ajos `C1455708`, Enontekiö, Kelottijärvi `C1458507`.
