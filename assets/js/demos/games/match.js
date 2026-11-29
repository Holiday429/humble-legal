/* Match Master — pair each Chinese word with its English meaning. */

import { shuffle, esc } from "../../lib/dom.js";
import { ICON } from "../../lib/icons.js";
import { GAME_WORDS } from "../../data/content.js";

export function mountMatch(area, { setBar, tm, toast }) {
  let pairs, tiles, sel, matched, score, combo, best, seconds, clock;

  function start() {
    pairs = shuffle(GAME_WORDS).slice(0, 6);
    tiles = shuffle(pairs.flatMap((p, i) => [{ id: i, text: p.zh, zh: true }, { id: i, text: p.en, zh: false }]))
      .map((t, k) => ({ ...t, key: k }));
    sel = null; matched = 0; score = 0; combo = 0; best = 0; seconds = 0;
    area.innerHTML = `<div class="mm-grid">${tiles.map(t => `<button class="mm-tile ${t.zh ? "zh" : ""}" data-k="${t.key}">${esc(t.text)}</button>`).join("")}</div>`;
    clearInterval(clock);
    clock = setInterval(() => { seconds += 1; bar(); }, 1000);
    bar();
  }
  const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const bar = () => setBar(`
    <span class="gm-pill in">${ICON.clock}${fmt(seconds)}</span>
    <span class="gm-pill out">${ICON.star}${score}</span>
    <span class="gm-pill out">${matched}/${pairs.length}</span>`);

  area.addEventListener("click", e => {
    const b = e.target.closest(".mm-tile");
    if (!b || b.classList.contains("gone") || b.classList.contains("good") || b.classList.contains("bad")) return;
    const t = tiles[+b.dataset.k];
    if (!sel) { sel = { t, b }; b.classList.add("sel"); return; }
    if (sel.b === b) { b.classList.remove("sel"); sel = null; return; }
    const a = sel; sel = null;
    a.b.classList.remove("sel");
    if (a.t.id === t.id && a.t.zh !== t.zh) {
      combo += 1; best = Math.max(best, combo); matched += 1; score += 10 + combo * 2;
      a.b.classList.add("good"); b.classList.add("good");
      if (combo >= 3) toast(`COMBO x${combo}!`);
      tm.after(380, () => { a.b.classList.add("gone"); b.classList.add("gone"); });
      bar();
      if (matched === pairs.length) {
        clearInterval(clock);
        tm.after(650, () => {
          area.insertAdjacentHTML("beforeend", `
            <div class="app-overlay">
              <h4>All matched!</h4>
              <div class="app-stats">
                <div class="app-stat neu-sm"><b>${fmt(seconds)}</b><span>Time</span></div>
                <div class="app-stat neu-sm"><b>${score}</b><span>Score</span></div>
                <div class="app-stat neu-sm"><b>x${best}</b><span>Best combo</span></div>
              </div>
              <button class="app-btn" data-again>Play again</button>
            </div>`);
          area.querySelector("[data-again]").addEventListener("click", start);
        });
      }
    } else {
      combo = 0;
      a.b.classList.add("bad"); b.classList.add("bad");
      tm.after(450, () => { a.b.classList.remove("bad"); b.classList.remove("bad"); });
    }
  });

  start();
  return () => clearInterval(clock);
}
