// The film on the screen, one at a time: a live video of YouTube, or the last day of a webcam of Windy. Nothing ever lies over the
// player: YouTube asks for that. films.css gives it its room.
import { createWindyPlayer } from "../windy/player.js";
import { createPlayer } from "./player.js";

const START_MS = 20 * 1000;

const screen = document.getElementById("film");
const room = document.getElementById("film-room");
const title = document.getElementById("title");

// onNews: gets "plays", "is-dead" or "is-late" for the film on the screen. onTouch: someone pressed on the player. onShow: a
// film comes on the screen.
export function createFilmScreen({ onNews, onTouch, onShow }) {
  let player = null;
  let isWaiting = false;
  let isPlaying = false;
  let timer;

  function hide() {
    clearTimeout(timer);
    player?.stop();
    player = null;
    isWaiting = false;
    isPlaying = false;
    screen.hidden = true;
    document.body.classList.remove("is-in-film");
  }

  // address: of the player of a webcam. YouTube has its own.
  function show(film, address) {
    hide();
    const tell = (news) => {
      clearTimeout(timer);
      isWaiting = false;
      isPlaying = news === "plays";
      onNews(news);
    };
    player =
      address === undefined ? createPlayer(film, tell) : createWindyPlayer(film, address, tell);
    isWaiting = true;
    timer = setTimeout(() => tell("is-late"), START_MS);
    document.body.classList.add("is-in-film");
    screen.hidden = false;
    onShow();
    room.append(player.element);
  }

  // A press on the player takes the keys away from the page. They come back, so Escape still leaves. Who came with the Tab key stays.
  addEventListener("blur", () => {
    const element = player?.element;
    if (element !== undefined && document.activeElement === element && element.matches(":hover")) {
      onTouch();
      setTimeout(() => title.focus());
    }
  });

  return { show, hide, isWaiting: () => isWaiting, isPlaying: () => isPlaying };
}
