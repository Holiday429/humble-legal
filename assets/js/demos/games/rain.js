/* Character Rain — tiles fall down discrete columns (CharacterRainModel,
   GAME_PLAN G-2). The clue at the bottom is a meaning; tap the tile that
   matches before it lands. A wrong tap or a missed answer joins the stack;
   a full column ends the round. Challenge mode: 3 lives.
   Scoring as in the app: 10 + height bonus + combo × 2. */

import { shuffle } from "../../lib/dom.js";
import { ICON } from "../../lib/icons.js";
import { GAME_WORDS } from "../../data/content.js";

const COLUMNS = 4;
const CAPACITY = 6;

export function mountRain(area, { setBar, tm, toast, isActive }) {
  let drops, stack, score, combo, lives, target, speed, raf, last, running, field, id, pool;

  function start() {
    area.innerHTML = `
      <div class="cr-field" data-field>${Array.from({ length: COLUMNS - 1 }, (_, i) => `<span class="cr-col-line" style="left:${((i + 1) / COLUMNS) * 100}%"></span>`).join("")}</div>
      <div class="cr-clue neu" data-clue></div>`;
    field = area.querySelector("[data-field]");
    drops = []; stack = Array.from({ length: COLUMNS }, () => []);
    score = 0; combo = 0; lives = 3; speed = 0.13; id = 0;
    pool = shuffle(GAME_WORDS);
    running = true; last = performance.now();
    round();
    bar();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
  }

  const geo = () => {
    const w = field.clientWidth, h = field.clientHeight;
    const colW = w / COLUMNS;
    const side = Math.min(colW - 10, h / (CAPACITY + 2));
    return { w, h, colW, side };
  };

  function bar() {
    setBar(`
      <span class="gm-pill in">${ICON.star}${score}</span>
      <span class="gm-pill out">Lv.${1 + Math.floor(score / 80)}</span>
      ${combo > 1 ? `<span class="gm-pill out" style="color:var(--warning)">x${combo}</span>` : ""}
      <span class="gm-pill in cr-hearts">${[0, 1, 2].map(i => `<span class="${i < lives ? "" : "lost"}">${ICON.heart}</span>`).join("")}</span>`);
  }

  function round() {
    target = pool[(id + Math.floor(Math.random() * 3)) % pool.length];
    area.querySelector("[data-clue]").textContent = target.en;
    const free = shuffle([...Array(COLUMNS).keys()].filter(c => stack[c].length < CAPACITY && !drops.some(d => d.col === c && d.y < 0.35)));
    const distract = shuffle(pool.filter(p => p !== target)).slice(0, Math.min(2, Math.max(0, free.length - 1)));
    [target, ...distract].forEach((wd, i) => {
      if (free[i] === undefined) return;
      spawn(wd, free[i], -0.12 - i * 0.22);
    });
  }

  function spawn(word, col, y) {
    const n = document.createElement("button");
    n.className = "cr-tile";
    n.textContent = word.zh;
    n.dataset.id = String(id);
    field.appendChild(n);
    drops.push({ id: id++, word, col, y, node: n, falling: false });
  }

  function settle(d, missed) {
    d.node.remove();
    drops = drops.filter(x => x !== d);
    stack[d.col].push({ zh: d.word.zh, missed });
    if (stack[d.col].length >= CAPACITY) end("A column filled up");
  }

  function tap(d) {
    if (!running) return;
    const { colW, side, h } = geo();
    const x = (d.col + 0.5) * colW, y = d.y * h + side / 2;
    if (d.word === target) {
      combo += 1;
      const pts = 10 + Math.max(0, Math.round((1 - d.y) * 10)) + combo * 2;
      score += pts;
      splash(x, y, `+${pts}`, "var(--success)");
      d.node.remove(); drops = drops.filter(o => o !== d);
      stack[d.col].shift(); // a good answer relieves that column
      if (combo >= 3) toast(`COMBO x${combo}!`);
      // The other tiles of the round clear away and a new clue comes in.
      drops.forEach(o => o.node.remove());
      drops = [];
      speed = Math.min(0.24, speed + 0.006);
      round();
    } else {
      combo = 0; lives -= 1;
      splash(x, y, "✕", "var(--error)");
      d.falling = true;
      if (lives <= 0) end("Out of lives");
    }
    bar(); drawStack();
  }

  function splash(x, y, text, color) {
    const s = document.createElement("span");
    s.className = "cr-splash"; s.textContent = text; s.style.left = `${x}px`; s.style.top = `${y}px`; s.style.color = color;
    field.appendChild(s);
    tm.after(800, () => s.remove());
  }

  function drawStack() {
    field.querySelectorAll(".cr-block").forEach(n => n.remove());
    const { colW, side, h } = geo();
    stack.forEach((col, c) => col.forEach((b, row) => {
      const n = document.createElement("span");
      n.className = "cr-block" + (b.missed ? " missed" : "");
      n.textContent = b.zh;
      Object.assign(n.style, { width: `${side}px`, height: `${side}px`, left: `${(c + 0.5) * colW - side / 2}px`, top: `${h - (row + 1) * (side + 3) - 4}px`, fontSize: `${side * 0.46}px` });
      field.appendChild(n);
    }));
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (running && isActive()) {
      const { colW, side, h } = geo();
      for (const d of [...drops]) {
        d.y += (d.falling ? 1.6 : speed) * dt;
        const floor = (h - (stack[d.col].length + 1) * (side + 3) - 4) / h;
        if (d.y >= floor) {
          const wasTarget = d.word === target;
          settle(d, wasTarget);
          if (!running) break;
          if (wasTarget) { combo = 0; lives -= 1; bar(); if (lives <= 0) { end("Out of lives"); break; } drops.forEach(o => o.node.remove()); drops = []; round(); }
          drawStack();
          continue;
        }
        Object.assign(d.node.style, { width: `${side}px`, height: `${side}px`, left: `${(d.col + 0.5) * colW - side / 2}px`, top: `${d.y * h}px`, fontSize: `${side * 0.46}px` });
      }
      if (running && drops.length === 0) round();
    }
    raf = requestAnimationFrame(tick);
  }

  function end(reason) {
    running = false;
    tm.after(300, () => {
      area.insertAdjacentHTML("beforeend", `
        <div class="app-overlay"><h4>Round over</h4><p>${reason}</p>
          <div class="app-stats"><div class="app-stat neu-sm"><b>${score}</b><span>Score</span></div></div>
          <button class="app-btn" data-again>Play again</button></div>`);
      area.querySelector("[data-again]").addEventListener("click", start);
    });
  }

  area.addEventListener("pointerdown", e => {
    const n = e.target.closest(".cr-tile");
    if (!n) return;
    e.preventDefault();
    const d = drops.find(x => String(x.id) === n.dataset.id);
    if (d && !d.falling) tap(d);
  });

  start();
  drawStack();
  return () => cancelAnimationFrame(raf);
}
