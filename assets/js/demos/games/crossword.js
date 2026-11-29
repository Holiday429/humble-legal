/* Crossword Puzzle — pool input mode: tap a cell, then a character.
   A staircase of four words that share characters:
     中文 (across) · 文学 (down) · 学生 (across) · 生日 (down) */

import { shuffle } from "../../lib/dom.js";
import { ICON } from "../../lib/icons.js";

const WORDS = [
  { id: "1a", n: 1, dir: "Across", zh: "中文", clue: "Chinese, the language", cells: [[0, 0], [0, 1]] },
  { id: "2d", n: 2, dir: "Down", zh: "文学", clue: "Literature", cells: [[0, 1], [1, 1]] },
  { id: "3a", n: 3, dir: "Across", zh: "学生", clue: "Student", cells: [[1, 1], [1, 2]] },
  { id: "4d", n: 4, dir: "Down", zh: "生日", clue: "Birthday", cells: [[1, 2], [2, 2]] },
];
const SIZE = 3;
const POOL_EXTRA = ["月", "大", "人"];

export function mountCrossword(area, { setBar, tm, toast }) {
  let fill, sel, word, solved, hints;
  const key = (r, c) => `${r},${c}`;
  const answer = {};
  WORDS.forEach(w => w.cells.forEach(([r, c], i) => { answer[key(r, c)] = w.zh[i]; }));
  const numberAt = {};
  WORDS.forEach(w => { numberAt[key(...w.cells[0])] ??= w.n; });

  function start() {
    fill = {}; solved = new Set(); hints = 2;
    sel = key(0, 0); word = WORDS[0];
    const pool = shuffle([...new Set(WORDS.flatMap(w => [...w.zh])), ...POOL_EXTRA]);
    area.innerHTML = `
      <div class="cw-board" style="grid-template-columns:repeat(${SIZE}, auto)">
        ${Array.from({ length: SIZE * SIZE }, (_, i) => {
          const r = Math.floor(i / SIZE), c = i % SIZE, k = key(r, c);
          return answer[k]
            ? `<button class="cw-cell" data-cell="${k}">${numberAt[k] ? `<span class="cw-num">${numberAt[k]}</span>` : ""}<span data-ch></span></button>`
            : `<span class="cw-cell void"></span>`;
        }).join("")}
      </div>
      <div class="cw-clue neu" data-clue></div>
      <div class="cw-list" data-list></div>
      <div class="cw-pool">${pool.map(ch => `<button data-ch="${ch}">${ch}</button>`).join("")}</div>`;
    paint();
  }

  const wordsAt = k => WORDS.filter(w => w.cells.some(([r, c]) => key(r, c) === k));

  function paint() {
    const inWord = new Set(word.cells.map(([r, c]) => key(r, c)));
    area.querySelectorAll("[data-cell]").forEach(b => {
      const k = b.dataset.cell;
      b.querySelector("[data-ch]").textContent = fill[k] || "";
      b.classList.toggle("sel", k === sel);
      b.classList.toggle("hl", inWord.has(k) && k !== sel);
      const done = wordsAt(k).some(w => solved.has(w.id));
      b.classList.toggle("ok", done);
      b.classList.toggle("no", !!fill[k] && !done && wordsAt(k).every(w => w.cells.every(([r, c]) => fill[key(r, c)])) && fill[k] !== answer[k]);
    });
    area.querySelector("[data-clue]").innerHTML = `<b>${word.n} ${word.dir}</b>${word.clue}`;
    area.querySelector("[data-list]").innerHTML = WORDS.map(w => `<span class="${solved.has(w.id) ? "solved" : ""}">${w.n} ${w.dir}: ${w.clue}</span>`).join("");
    setBar(`<span class="gm-pill out">${solved.size}/${WORDS.length} words</span><span class="gm-pill in">${ICON.bulb}${hints}</span>`);
  }

  function place(ch) {
    if (!sel) return;
    fill[sel] = ch;
    WORDS.forEach(w => {
      if (!solved.has(w.id) && w.cells.every(([r, c], i) => fill[key(r, c)] === w.zh[i])) {
        solved.add(w.id);
        toast(`${w.zh} ✓`);
      }
    });
    // advance to the next empty cell of the current word
    const next = word.cells.map(([r, c]) => key(r, c)).find(k => !fill[k]);
    if (next) sel = next;
    else {
      const open = WORDS.find(w => !solved.has(w.id));
      if (open) { word = open; sel = open.cells.map(([r, c]) => key(r, c)).find(k => fill[k] !== answer[k]) || key(...open.cells[0]); }
    }
    paint();
    if (solved.size === WORDS.length) {
      tm.after(500, () => {
        area.insertAdjacentHTML("beforeend", `
          <div class="app-overlay"><h4>Puzzle solved!</h4><p>4 words, ${2 - hints} hints used</p><button class="app-btn" data-again>Play again</button></div>`);
        area.querySelector("[data-again]").addEventListener("click", start);
      });
    }
  }

  area.addEventListener("click", e => {
    const cell = e.target.closest("[data-cell]");
    if (cell) {
      const k = cell.dataset.cell;
      const ws = wordsAt(k);
      // Tapping the selected cell again switches between across and down.
      if (k === sel && ws.length > 1) word = ws.find(w => w !== word) || word;
      else if (!ws.includes(word)) word = ws[0];
      sel = k; paint(); return;
    }
    const p = e.target.closest(".cw-pool button");
    if (p) place(p.dataset.ch);
  });

  start();
  return () => {};
}
