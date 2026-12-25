// The film on the screen, one at a time. An open stream fills the window like the picture of a camera. Nothing ever lies over the
// player of YouTube, because YouTube asks for that: films.css gives it a room of its own.
import { isFromYoutube } from "./films.js";
import { createOpenPlayer } from "./open-player.js";
import { createPlayer } from "./player.js";

const START_MS = 20 * 1000;

const screen = document.getElementById("film");
const room = document.getElementById("film-room");
const pictureLayer = document.getElementById("camera");
const title = document.getElementById("title");

// onNews: gets "is-late", or the news of a player (player.js, open-player.js), for the film on the screen. onTouch: someone pressed on the player.
export function createFilmScreen({ onNews, onTouch }) {
  let player = null;
  let isWaiting = false;
  let timer;

  function hide() {
    clearTimeout(timer);
    player?.stop();
    player = null;
    isWaiting = false;
    screen.hidden = true;
    document.body.classList.remove("is-in-film");
  }

  function show(film) {
    hide();
    const tell = (news) => {
      clearTimeout(timer);
      isWaiting = false;
      onNews(news);
    };
    const hasRoom = isFromYoutube(film);
    player = hasRoom ? createPlayer(film, tell) : createOpenPlayer(film, tell);
    isWaiting = true;
    timer = setTimeout(() => tell("is-late"), START_MS);
    document.body.classList.toggle("is-in-film", hasRoom);
    screen.hidden = !hasRoom;
    (hasRoom ? room : pictureLayer).append(player.element);
  }

  // A press on the player of YouTube takes the keys away from the page. They come back, so Escape still leaves. Who came with the Tab key stays.
  addEventListener("blur", () => {
    const element = player?.element;
    const isInFrame = element instanceof HTMLIFrameElement && document.activeElement === element;
    if (isInFrame && element.matches(":hover")) {
      onTouch();
      setTimeout(() => title.focus());
    }
  });

  return { show, hide, isWaiting: () => isWaiting };
}
