/* Game hub demo — one phone, four playable games. */

import { createPhone } from "../lib/phone.js";
import { ICON } from "../lib/icons.js";
import { timers } from "../lib/dom.js";
import { watchVisible } from "../lib/motion.js";
import { mountMatch } from "./games/match.js";
import { mountCrossword } from "./games/crossword.js";
import { mountRain } from "./games/rain.js";
import { mountWordHunt } from "./games/wordhunt.js";

const GAMES = {
  match: { title: "Match Master", mount: mountMatch },
  crossword: { title: "Crossword Puzzle", mount: mountCrossword },
  rain: { title: "Character Rain", mount: mountRain },
  hunt: { title: "Word Hunt", mount: mountWordHunt },
};

export function mountGames(host, { initial = "match" } = {}) {
  const { body } = createPhone(host, { tab: "game" });
  let visible = false;
  const stop = watchVisible(host, v => { visible = v; });
  let current = null;

  function show(id) {
    current?.destroy();
    const g = GAMES[id];
    const tm = timers();
    body.innerHTML = `
      <div class="app-screen enter">
        <div class="app-nav"><span class="app-nav-btn">${ICON.back}</span><span class="app-nav-title">${g.title}</span><span style="width:calc(36 * var(--u))"></span></div>
        <div class="gm-bar" data-bar></div>
        <div class="gm-area" data-area></div>
      </div>`;
    const screen = body.firstElementChild;
    const barEl = screen.querySelector("[data-bar]");
    const area = screen.querySelector("[data-area]");
    const toast = text => {
      const t = document.createElement("span");
      t.className = "app-toast"; t.textContent = text;
      screen.appendChild(t);
      tm.after(1200, () => t.remove());
    };
    const cleanup = g.mount(area, { setBar: html => { barEl.innerHTML = html; }, tm, toast, isActive: () => visible && !document.hidden });
    current = { destroy() { tm.clear(); cleanup?.(); } };
  }

  show(initial);
  return { show, destroy() { current?.destroy(); stop(); } };
}
