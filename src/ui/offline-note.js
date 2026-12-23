// "You are offline" in the title, while the network is away: then the weather and the search can not come. The browser says when it
// goes and comes back. The time, the sun and the picture go on.

import { addTitlePart } from "./title-extra.js";

const note = document.createElement("span");
note.id = "offline-note";
note.className = "title-line";
note.setAttribute("role", "status");
note.textContent = "You are offline";

addTitlePart({ order: 2, element: note, isWanted: () => !navigator.onLine });
